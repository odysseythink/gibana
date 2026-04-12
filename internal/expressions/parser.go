package expressions

import (
	"fmt"
	"strconv"
	"strings"
	"unicode"
)

// Parse parses an expression string into an ExpressionAST.
//
// Expression syntax:
//
//	fn1 arg1="val" arg2=42 | fn2 arg={subExpr}
//
// Function names may contain alphanumeric characters, underscores, and hyphens.
// Pipe (|) separates functions in the pipeline.
// Arguments are name=value pairs.
// Values may be:
//   - double-quoted strings (backslash-escaped)
//   - single-quoted strings
//   - numeric literals (parsed as float64)
//   - boolean literals (true/false)
//   - sub-expressions enclosed in {...}
func Parse(input string) (*ExpressionAST, error) {
	p := &parser{input: input, pos: 0}
	return p.parseExpression()
}

// parser holds the parsing state.
type parser struct {
	input string
	pos   int
}

// peek returns the byte at the current position without advancing.
func (p *parser) peek() (byte, bool) {
	if p.pos >= len(p.input) {
		return 0, false
	}
	return p.input[p.pos], true
}

// consume returns the byte at the current position and advances.
func (p *parser) consume() (byte, bool) {
	if p.pos >= len(p.input) {
		return 0, false
	}
	ch := p.input[p.pos]
	p.pos++
	return ch, true
}

// skipWhitespace advances past any whitespace characters.
func (p *parser) skipWhitespace() {
	for p.pos < len(p.input) {
		if unicode.IsSpace(rune(p.input[p.pos])) {
			p.pos++
		} else {
			break
		}
	}
}

// isFuncNameChar reports whether ch is valid inside a function or argument name.
func isFuncNameChar(ch byte) bool {
	return ch == '_' || ch == '-' || (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9')
}

// parseName reads a name token (function name or argument name).
func (p *parser) parseName() (string, error) {
	start := p.pos
	for p.pos < len(p.input) && isFuncNameChar(p.input[p.pos]) {
		p.pos++
	}
	if p.pos == start {
		ch, ok := p.peek()
		if !ok {
			return "", fmt.Errorf("expected name at position %d, got end of input", p.pos)
		}
		return "", fmt.Errorf("expected name at position %d, got %q", p.pos, ch)
	}
	return p.input[start:p.pos], nil
}

// parseDoubleQuotedString reads a double-quoted string value (backslash escapes supported).
func (p *parser) parseDoubleQuotedString() (string, error) {
	// consume opening "
	p.pos++
	var buf strings.Builder
	for {
		if p.pos >= len(p.input) {
			return "", fmt.Errorf("unterminated double-quoted string")
		}
		ch := p.input[p.pos]
		if ch == '"' {
			p.pos++ // consume closing "
			return buf.String(), nil
		}
		if ch == '\\' {
			p.pos++
			if p.pos >= len(p.input) {
				return "", fmt.Errorf("unterminated escape sequence in string")
			}
			esc := p.input[p.pos]
			p.pos++
			switch esc {
			case '"':
				buf.WriteByte('"')
			case '\\':
				buf.WriteByte('\\')
			case 'n':
				buf.WriteByte('\n')
			case 'r':
				buf.WriteByte('\r')
			case 't':
				buf.WriteByte('\t')
			default:
				buf.WriteByte('\\')
				buf.WriteByte(esc)
			}
			continue
		}
		buf.WriteByte(ch)
		p.pos++
	}
}

// parseSingleQuotedString reads a single-quoted string value.
func (p *parser) parseSingleQuotedString() (string, error) {
	// consume opening '
	p.pos++
	var buf strings.Builder
	for {
		if p.pos >= len(p.input) {
			return "", fmt.Errorf("unterminated single-quoted string")
		}
		ch := p.input[p.pos]
		if ch == '\'' {
			p.pos++ // consume closing '
			return buf.String(), nil
		}
		if ch == '\\' {
			p.pos++
			if p.pos >= len(p.input) {
				return "", fmt.Errorf("unterminated escape sequence in single-quoted string")
			}
			esc := p.input[p.pos]
			p.pos++
			switch esc {
			case '\'':
				buf.WriteByte('\'')
			case '\\':
				buf.WriteByte('\\')
			default:
				buf.WriteByte('\\')
				buf.WriteByte(esc)
			}
			continue
		}
		buf.WriteByte(ch)
		p.pos++
	}
}

// parseSubExpression reads a sub-expression enclosed in {...}.
func (p *parser) parseSubExpression() (*ExpressionAST, error) {
	// consume opening {
	p.pos++
	// find the matching closing }
	depth := 1
	start := p.pos
	for p.pos < len(p.input) && depth > 0 {
		ch := p.input[p.pos]
		if ch == '{' {
			depth++
		} else if ch == '}' {
			depth--
		}
		p.pos++
	}
	if depth != 0 {
		return nil, fmt.Errorf("unterminated sub-expression (missing closing '}')")
	}
	// inner content is input[start : p.pos-1]
	inner := p.input[start : p.pos-1]
	sub, err := Parse(strings.TrimSpace(inner))
	if err != nil {
		return nil, fmt.Errorf("error in sub-expression: %w", err)
	}
	return sub, nil
}

// parseValue reads a single argument value: string, number, bool, or sub-expression.
func (p *parser) parseValue() (interface{}, error) {
	if p.pos >= len(p.input) {
		return nil, fmt.Errorf("expected value at position %d, got end of input", p.pos)
	}
	ch := p.input[p.pos]

	switch {
	case ch == '"':
		return p.parseDoubleQuotedString()
	case ch == '\'':
		return p.parseSingleQuotedString()
	case ch == '{':
		return p.parseSubExpression()
	default:
		// Read until whitespace or pipe — could be number, bool, or bare word
		start := p.pos
		for p.pos < len(p.input) {
			c := p.input[p.pos]
			if unicode.IsSpace(rune(c)) || c == '|' {
				break
			}
			p.pos++
		}
		token := p.input[start:p.pos]
		if token == "" {
			return nil, fmt.Errorf("empty value token at position %d", start)
		}
		// boolean
		if token == "true" {
			return true, nil
		}
		if token == "false" {
			return false, nil
		}
		// numeric
		if f, err := strconv.ParseFloat(token, 64); err == nil {
			return f, nil
		}
		// treat as unquoted string
		return token, nil
	}
}

// parseFunction reads a function call: name [arg=value ...].
func (p *parser) parseFunction() (ExpressionASTFunc, error) {
	fn := ExpressionASTFunc{
		Type:      "function",
		Arguments: make(map[string][]interface{}),
	}

	name, err := p.parseName()
	if err != nil {
		return fn, fmt.Errorf("expected function name: %w", err)
	}
	fn.Function = name

	// Parse arguments until we hit a pipe or end of input.
	for {
		p.skipWhitespace()
		if p.pos >= len(p.input) {
			break
		}
		ch := p.input[p.pos]
		if ch == '|' {
			break
		}
		// Peek ahead: if this looks like name=..., it's an argument.
		// We need to distinguish an argument name from the next function name
		// (which only happens after a |, so everything here is an argument).
		argName, err := p.parseName()
		if err != nil {
			return fn, fmt.Errorf("expected argument name: %w", err)
		}
		// expect '='
		if p.pos >= len(p.input) || p.input[p.pos] != '=' {
			return fn, fmt.Errorf("expected '=' after argument name %q at position %d", argName, p.pos)
		}
		p.pos++ // consume '='
		val, err := p.parseValue()
		if err != nil {
			return fn, fmt.Errorf("error parsing value for argument %q: %w", argName, err)
		}
		fn.Arguments[argName] = append(fn.Arguments[argName], val)
	}

	return fn, nil
}

// parseExpression reads a full pipeline expression.
func (p *parser) parseExpression() (*ExpressionAST, error) {
	ast := &ExpressionAST{
		Type:  "expression",
		Chain: []ExpressionASTFunc{},
	}

	for {
		p.skipWhitespace()
		if p.pos >= len(p.input) {
			break
		}
		fn, err := p.parseFunction()
		if err != nil {
			return nil, err
		}
		ast.Chain = append(ast.Chain, fn)

		p.skipWhitespace()
		if p.pos >= len(p.input) {
			break
		}
		if p.input[p.pos] == '|' {
			p.pos++ // consume '|'
			continue
		}
		break
	}

	return ast, nil
}
