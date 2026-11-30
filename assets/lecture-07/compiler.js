"use strict";

const Chapter6Compiler = (() => {
  const symbols = Object.freeze({x:0,y:4,d:0});
  const labels = {"+":"ADD","-":"SUB","*":"MUL","/":"DIV"};
  const terminal = /[A-Za-z_][A-Za-z0-9_]*|[0-9]+|[-+*/=;()]|\s+/y;
  const assignment = { "=":"指派", ";":"分號", "(":"左括號", ")":"右括號" };
  const fail = (stage,position,message) => { throw {stage,position,message}; };

  function tokenize(source, tokens) {
    let position = 0;
    while (position < source.length) {
      terminal.lastIndex = position;
      const match = terminal.exec(source);
      if (!match) fail(1,position,"這個字元沒有對應的詞彙規則。");
      const [value] = match;
      if (!/^\s/.test(value)) {
        const kind = /^\d/.test(value) ? "整數" : /^[a-z_]/i.test(value) ? "識別字" : assignment[value] ?? "運算子";
        tokens.push({value,kind,position});
      }
      position += value.length;
    }
  }

  function parse(tokens, end) {
    let index = 0;
    const peek = () => tokens[index] ?? {value:"",position:end};
    const has = (...values) => values.includes(peek().value);
    const expect = (test, name) => {
      const token = peek();
      if (!test(token)) fail(2,token.position,"此處需要" + name + "。");
      index++;
      return token;
    };
    const fixed = value => expect(token => token.value === value, "「" + value + "」");
    const name = () => expect(token => token.kind === "識別字","識別字");
    function factor() {
      if (has("(")) {
        fixed("(");
        const node = expression();
        fixed(")");
        return node;
      }
      return expect(token => token.kind === "整數" || token.kind === "識別字","整數、識別字或左括號");
    }
    function product() {
      let left = factor();
      while (has("*","/")) {
        const operator = tokens[index++];
        left = {...operator,left,right:factor()};
      }
      return left;
    }
    function expression() {
      let left = product();
      while (has("+","-")) {
        const operator = tokens[index++];
        left = {...operator,left,right:product()};
      }
      return left;
    }
    const left = name();
    const operator = fixed("=");
    const right = expression();
    fixed(";");
    if (index !== tokens.length) fail(2,peek().position,"此處應是結尾。實驗一次接受一個指派。");
    return {...operator,left,right};
  }

  function calculate(operator, first, second) {
    switch (operator) {
      case "+": return first + second;
      case "-": return first - second;
      case "*": return first * second;
      case "/": return second === 0 ? NaN : Math.trunc(first / second);
    }
  }

  function compile(source, inputs = symbols) {
    const result = {tokens:[],identifiers:[],ir:[],folded:[],instructions:[],trace:[]};
    try {
      tokenize(source,result.tokens);
      result.tree = parse(result.tokens,source.length);
      function validate(node) {
        if (node.left) {
          validate(node.left);
          validate(node.right);
        }
        if (node.kind === "整數" && !Number.isSafeInteger(Number(node.value))) fail(3,node.position,"整數超過這台教學機的精確範圍。");
        if (node.kind !== "識別字") return;
        result.identifiers.push(node);
        if (!Object.hasOwn(symbols,node.value)) fail(3,node.position,"符號表找不到名稱「"+node.value+"」。");
      }
      validate(result.tree);
      function lower(tree, lines) {
        function lowerNode(node) {
          if (!node.left) return node.value;
          const left = lowerNode(node.left);
          const right = lowerNode(node.right);
          const temp = "t" + (lines.length + 1);
          lines.push(temp + " = " + left + " " + node.value + " " + right);
          return temp;
        }
        const expression = lowerNode(tree.right);
        lines.push(tree.left.value + " = " + expression);
      }
      function fold(node) {
        if (!node.left) return node;
        const left = fold(node.left);
        const right = fold(node.right);
        if (left.kind === "整數" && right.kind === "整數") {
          const output = calculate(node.value,Number(left.value),Number(right.value));
          if (Number.isSafeInteger(output)) return {...node,kind:"整數",value:String(output),left:undefined,right:undefined};
        }
        return {...node,left,right};
      }
      lower(result.tree,result.ir);
      result.optimized = {...result.tree,right:fold(result.tree.right)};
      lower(result.optimized,result.folded);
      function emit(node) {
        if (node.left) {
          emit(node.left);
          emit(node.right);
          result.instructions.push({name:labels[node.value],operator:node.value,position:node.position});
        } else {
          result.instructions.push({name:node.kind === "識別字" ? "LOAD" : "PUSH",value:node.value,position:node.position});
        }
      }
      emit(result.optimized.right);
      result.instructions.push({name:"STORE",value:result.tree.left.value});
      const memory = {...symbols};
      for (const name of Object.keys(symbols)) {
        if (Object.hasOwn(inputs,name)) memory[name] = inputs[name];
      }
      const stack = [];
      for (const instruction of result.instructions) {
        const {name,value,operator,position} = instruction;
        if (name === "PUSH") stack.push(Number(value));
        else if (name === "LOAD") stack.push(memory[value]);
        else if (name === "STORE") memory[value] = stack.pop();
        else {
          const second = stack.at(-1), first = stack.at(-2);
          if (operator === "/" && second === 0) fail(7,position,"執行時讀到零分母，未寫回左側變數。");
          const output = calculate(operator,first,second);
          if (!Number.isSafeInteger(output)) fail(7,position,"運算結果超過教學機的精確整數範圍。");
          stack.splice(-2,2,output);
        }
        result.trace.push({instruction,stack:[...stack],memory:{...memory}});
      }
    } catch (error) {
      if (!Number.isInteger(error.stage)) throw error;
      result.error = error;
    }
    return result;
  }

  return {compile,symbols};
})();
