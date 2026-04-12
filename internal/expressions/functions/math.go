package functions

import (
	"context"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"unicode"

	"github.com/odysseythink/gibana/internal/expressions"
)

// RegisterMathFunctions registers the "math" function into reg.
func RegisterMathFunctions(reg *expressions.FunctionRegistry) {
	reg.Register(&expressions.ExpressionFunction{
		Name: "math",
		Help: "Evaluates a math expression string and returns a number.",
		Type: "number",
		Args: map[string]expressions.ArgumentDef{
			"expression": {
				Types:    []string{"string"},
				Help:     "A math expression string, e.g. \"2+3\" or \"10/2\".",
				Required: true,
			},
		},
		Fn: func(ctx context.Context, input interface{}, args map[string]interface{}) (interface{}, error) {
			expr, ok := args["expression"].(string)
			if !ok {
				return nil, errors.New("math: expression argument must be a string")
			}
			result, err := evalMath(expr)
			if err != nil {
				return nil, fmt.Errorf("math: %w", err)
			}
			return result, nil
		},
	})
}

// evalMath evaluates a simple arithmetic expression string supporting +, -, *, /
// and parentheses. It returns a float64 result or an error.
func evalMath(expr string) (float64, error) {
	p := &mathParser{input: strings.TrimSpace(expr), pos: 0}
	result, err := p.parseExpr()
	if err != nil {
		return 0, err
	}
	p.skipWhitespace()
	if p.pos != len(p.input) {
		return 0, fmt.Errorf("unexpected character %q at position %d", string(p.input[p.pos]), p.pos)
	}
	return result, nil
}

// mathParser is a simple recursive-descent parser for arithmetic expressions.
type mathParser struct {
	input string
	pos   int
}

func (p *mathParser) skipWhitespace() {
	for p.pos < len(p.input) && unicode.IsSpace(rune(p.input[p.pos])) {
		p.pos++
	}
}

func (p *mathParser) peek() (byte, bool) {
	p.skipWhitespace()
	if p.pos >= len(p.input) {
		return 0, false
	}
	return p.input[p.pos], true
}

// parseExpr handles + and - (lowest precedence).
func (p *mathParser) parseExpr() (float64, error) {
	left, err := p.parseTerm()
	if err != nil {
		return 0, err
	}
	for {
		ch, ok := p.peek()
		if !ok || (ch != '+' && ch != '-') {
			break
		}
		p.pos++
		right, err := p.parseTerm()
		if err != nil {
			return 0, err
		}
		if ch == '+' {
			left += right
		} else {
			left -= right
		}
	}
	return left, nil
}

// parseTerm handles * and / (higher precedence).
func (p *mathParser) parseTerm() (float64, error) {
	left, err := p.parseFactor()
	if err != nil {
		return 0, err
	}
	for {
		ch, ok := p.peek()
		if !ok || (ch != '*' && ch != '/') {
			break
		}
		p.pos++
		right, err := p.parseFactor()
		if err != nil {
			return 0, err
		}
		if ch == '*' {
			left *= right
		} else {
			if right == 0 {
				return 0, errors.New("division by zero")
			}
			left /= right
		}
	}
	return left, nil
}

// parseFactor handles parentheses and numbers.
func (p *mathParser) parseFactor() (float64, error) {
	p.skipWhitespace()
	if p.pos >= len(p.input) {
		return 0, errors.New("unexpected end of expression")
	}

	// Handle unary minus
	if p.input[p.pos] == '-' {
		p.pos++
		val, err := p.parseFactor()
		if err != nil {
			return 0, err
		}
		return -val, nil
	}

	// Handle parentheses
	if p.input[p.pos] == '(' {
		p.pos++ // consume '('
		val, err := p.parseExpr()
		if err != nil {
			return 0, err
		}
		p.skipWhitespace()
		if p.pos >= len(p.input) || p.input[p.pos] != ')' {
			return 0, errors.New("missing closing parenthesis")
		}
		p.pos++ // consume ')'
		return val, nil
	}

	// Parse number
	start := p.pos
	if p.pos < len(p.input) && p.input[p.pos] == '+' {
		p.pos++
	}
	for p.pos < len(p.input) && (p.input[p.pos] == '.' || (p.input[p.pos] >= '0' && p.input[p.pos] <= '9')) {
		p.pos++
	}
	// Handle scientific notation: e.g. 1e10, 2.5e-3
	if p.pos < len(p.input) && (p.input[p.pos] == 'e' || p.input[p.pos] == 'E') {
		p.pos++
		if p.pos < len(p.input) && (p.input[p.pos] == '+' || p.input[p.pos] == '-') {
			p.pos++
		}
		for p.pos < len(p.input) && p.input[p.pos] >= '0' && p.input[p.pos] <= '9' {
			p.pos++
		}
	}

	token := p.input[start:p.pos]
	if token == "" {
		return 0, fmt.Errorf("unexpected character %q", string(p.input[p.pos]))
	}
	val, err := strconv.ParseFloat(token, 64)
	if err != nil {
		return 0, fmt.Errorf("invalid number %q", token)
	}
	return val, nil
}
