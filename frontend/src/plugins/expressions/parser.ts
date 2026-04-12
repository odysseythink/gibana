import type { ExpressionAST, ExpressionASTFunction, ExpressionASTArgument } from './ast';

class Parser {
  private pos: number = 0;
  private input: string;

  constructor(input: string) {
    this.input = input;
  }

  private peek(): string {
    return this.input[this.pos] ?? '';
  }

  private consume(): string {
    return this.input[this.pos++] ?? '';
  }

  private skipWhitespace(): void {
    while (this.pos < this.input.length && /\s/.test(this.input[this.pos])) {
      this.pos++;
    }
  }

  private isEnd(): boolean {
    return this.pos >= this.input.length;
  }

  parseExpression(): ExpressionAST {
    const chain: ExpressionASTFunction[] = [];

    this.skipWhitespace();
    while (!this.isEnd() && this.peek() !== '}') {
      const fn = this.parseFunction();
      chain.push(fn);
      this.skipWhitespace();
      // Consume pipe separator
      if (!this.isEnd() && this.peek() === '|') {
        this.consume(); // '|'
        this.skipWhitespace();
      }
    }

    return { type: 'expression', chain };
  }

  private parseFunction(): ExpressionASTFunction {
    this.skipWhitespace();
    const name = this.parseName();
    const args: Record<string, ExpressionASTArgument[]> = {};

    this.skipWhitespace();
    while (!this.isEnd() && this.peek() !== '|' && this.peek() !== '}') {
      // Try to parse a named argument: name=value
      // We need to look ahead to see if there's an '='
      const savedPos = this.pos;
      const possibleName = this.parseName();

      this.skipWhitespace();
      if (!this.isEnd() && this.peek() === '=') {
        // Named argument
        this.consume(); // '='
        this.skipWhitespace();
        const value = this.parseValue();
        if (!args[possibleName]) {
          args[possibleName] = [];
        }
        args[possibleName].push(value);
      } else {
        // Not a named argument, restore position and stop
        this.pos = savedPos;
        break;
      }

      this.skipWhitespace();
    }

    return { type: 'function', function: name, arguments: args };
  }

  private parseName(): string {
    this.skipWhitespace();
    let name = '';
    while (
      !this.isEnd() &&
      /[a-zA-Z0-9_\-.]/.test(this.input[this.pos])
    ) {
      name += this.consume();
    }
    if (name === '') {
      throw new Error(`Expected function name at position ${this.pos}, got '${this.peek()}'`);
    }
    return name;
  }

  private parseValue(): ExpressionASTArgument {
    this.skipWhitespace();
    const ch = this.peek();

    if (ch === '"') {
      return this.parseDoubleQuotedString();
    } else if (ch === "'") {
      return this.parseSingleQuotedString();
    } else if (ch === '{') {
      return this.parseSubExpression();
    } else if (ch === '-' || /[0-9]/.test(ch)) {
      return this.parseNumber();
    } else {
      // Could be boolean or unquoted string
      return this.parseUnquotedValue();
    }
  }

  private parseDoubleQuotedString(): string {
    this.consume(); // opening "
    let result = '';
    while (!this.isEnd() && this.peek() !== '"') {
      if (this.peek() === '\\') {
        this.consume(); // backslash
        const escaped = this.consume();
        switch (escaped) {
          case 'n': result += '\n'; break;
          case 't': result += '\t'; break;
          case 'r': result += '\r'; break;
          default: result += escaped;
        }
      } else {
        result += this.consume();
      }
    }
    if (this.isEnd()) {
      throw new Error('Unterminated double-quoted string');
    }
    this.consume(); // closing "
    return result;
  }

  private parseSingleQuotedString(): string {
    this.consume(); // opening '
    let result = '';
    while (!this.isEnd() && this.peek() !== "'") {
      if (this.peek() === '\\') {
        this.consume(); // backslash
        const escaped = this.consume();
        switch (escaped) {
          case 'n': result += '\n'; break;
          case 't': result += '\t'; break;
          case 'r': result += '\r'; break;
          default: result += escaped;
        }
      } else {
        result += this.consume();
      }
    }
    if (this.isEnd()) {
      throw new Error('Unterminated single-quoted string');
    }
    this.consume(); // closing '
    return result;
  }

  private parseSubExpression(): ExpressionAST {
    this.consume(); // '{'
    this.skipWhitespace();
    const expr = this.parseExpression();
    this.skipWhitespace();
    if (this.peek() !== '}') {
      throw new Error(`Expected '}' at position ${this.pos}`);
    }
    this.consume(); // '}'
    return expr;
  }

  private parseNumber(): number {
    let numStr = '';
    if (this.peek() === '-') {
      numStr += this.consume();
    }
    while (!this.isEnd() && /[0-9]/.test(this.peek())) {
      numStr += this.consume();
    }
    if (!this.isEnd() && this.peek() === '.') {
      numStr += this.consume();
      while (!this.isEnd() && /[0-9]/.test(this.peek())) {
        numStr += this.consume();
      }
    }
    const n = parseFloat(numStr);
    if (isNaN(n)) {
      throw new Error(`Invalid number: ${numStr}`);
    }
    return n;
  }

  private parseUnquotedValue(): ExpressionASTArgument {
    let val = '';
    while (
      !this.isEnd() &&
      !/\s/.test(this.peek()) &&
      this.peek() !== '|' &&
      this.peek() !== '}' &&
      this.peek() !== '='
    ) {
      val += this.consume();
    }
    if (val === 'true') return true;
    if (val === 'false') return false;
    return val;
  }
}

export function parse(input: string): ExpressionAST {
  const parser = new Parser(input.trim());
  return parser.parseExpression();
}
