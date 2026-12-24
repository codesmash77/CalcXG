// Bounded local rational arithmetic. No evaluator, code generation, external input
// or arbitrary expression grammar. The validated Math.js AST supplies operators
// and original numeric lexemes; BigInt only handles the decimal/rational subset.
const LIMIT=700,INTERMEDIATE=2100;
export const exactLimitError='That exact calculation exceeds the supported integer or rational precision. Use smaller values.';
const abs=n=>n<0n?-n:n;
const digits=n=>abs(n).toString().length;
const gcd=(a,b)=>{a=abs(a);b=abs(b);while(b){const t=a%b;a=b;b=t;}return a||1n;};
const ten=n=>10n**BigInt(n);
function bounded(n,d){if(d===0n)throw Error('That calculation has no finite real result.');if(n===0n)return {n:0n,d:1n};if(Math.max(digits(n),digits(d))>INTERMEDIATE*2)throw Error(exactLimitError);if(d<0n){n=-n;d=-d;}const g=gcd(n,d);n/=g;d/=g;if(Math.max(digits(n),digits(d))>INTERMEDIATE)throw Error(exactLimitError);return {n,d};}
export function exactLiteral(s){const match=/^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:e([+-]?\d+))?$/i.exec(s);if(!match)throw Error('Invalid numeric literal.');const [whole,fraction='']=match[2].split('.'),str=(whole||'0')+fraction;let n=BigInt(str);if(n===0n)return {n:0n,d:1n};if(match[1]==='-')n=-n;const exponent=Number(match[3]||0)-fraction.length;if(!Number.isSafeInteger(exponent)||Math.abs(exponent)>INTERMEDIATE)throw Error(exactLimitError);return exponent>=0?bounded(n*ten(exponent),1n):bounded(n,ten(-exponent));}
export function exactEquals(a,b){return a?.n===b?.n&&a?.d===b?.d;}
export function exactExponent(a){let e=digits(a.n)-digits(a.d);if(e>=0?abs(a.n)<a.d*ten(e):abs(a.n)*ten(-e)<a.d)e--;return e;}
export function exactToNumber(a){if(a.n===0n)return 0;const e=exactExponent(a),shift=39-e;const q=shift>=0?(abs(a.n)*ten(shift))/a.d:abs(a.n)/(a.d*ten(-shift));const value=Number((a.n<0n?'-':'')+q.toString()+'e'+String(-shift));if(!Number.isFinite(value))throw Error('That calculation has no finite real result.');if(value===0)throw Error('That calculation is too close to zero to represent.');return value;}
export function exactNegate(a){return {n:-a.n,d:a.d};}
export function exactAbs(a){return {n:abs(a.n),d:a.d};}
export function exactBinary(op,a,b){switch(op){case 'add':return bounded(a.n*b.d+b.n*a.d,a.d*b.d);case 'subtract':return bounded(a.n*b.d-b.n*a.d,a.d*b.d);case 'multiply':return bounded(a.n*b.n,a.d*b.d);case 'divide':return bounded(a.n*b.d,a.d*b.n);case 'pow':{
 if(b.d!==1n)return null;
 if(abs(b.n)>9007199254740991n)throw Error(exactLimitError);
 if(b.n===0n)return {n:1n,d:1n};if(a.n===0n&&b.n<0n)throw Error('That calculation has no finite real result.');if(a.n===0n)return {n:0n,d:1n};if(a.n===a.d)return {n:1n,d:1n};if(a.n===-a.d)return {n:b.n%2n===0n?1n:-1n,d:1n};
 const exp=Number(abs(b.n));if(exp>4096||Math.max(digits(a.n),digits(a.d))*exp>INTERMEDIATE*2)throw Error(exactLimitError);
 const p=a.n**BigInt(exp),q=a.d**BigInt(exp);return b.n<0n?bounded(q,p):bounded(p,q);
 }default:return null;}}
function isqrt(n){if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));for(;;){const y=(x+n/x)>>1n;if(y>=x)return x;x=y;}}
export function exactSqrt(a){if(a.n<0n)throw Error('That calculation has no finite real result.');const n=isqrt(a.n),d=isqrt(a.d);return n*n===a.n&&d*d===a.d?bounded(n,d):null;}
// A terminating decimal can be displayed exactly when it fits the bounded
// readout. Otherwise the number-format fallback is explicitly labeled rounded.
export function exactDisplay(a,max=32){if(a.n===0n)return '0';let d=a.d,twos=0,fives=0;while(d%2n===0n){d/=2n;twos++;}while(d%5n===0n){d/=5n;fives++;}if(d!==1n)return null;let scale=Math.max(twos,fives),s=(abs(a.n)*2n**BigInt(scale-twos)*5n**BigInt(scale-fives)).toString();const e=s.length-1-scale;s=s.replace(/0+$/,'');const sign=a.n<0n?'-':'';let out;if(e>=15||e<-9){out=sign+s[0]+(s.length>1?'.'+s.slice(1):'')+'e'+(e>=0?'+':'')+e;}else{const point=e+1;out=sign+(point<=0?'0.'+'0'.repeat(-point)+s:point>=s.length?s+'0'.repeat(point-s.length):s.slice(0,point)+'.'+s.slice(point));}return out.length<=max?out:null;}
export function exactSerialize(a){if(Math.max(digits(a.n),digits(a.d))>LIMIT)throw Error(exactLimitError);return {n:a.n.toString(),d:a.d.toString()};}
export function exactDeserialize(a){if(!a||typeof a!=='object'||Array.isArray(a)||typeof a.n!=='string'||typeof a.d!=='string'||a.n.length>LIMIT+1||a.d.length>LIMIT||!/^(-?[1-9]\d*|0)$/.test(a.n)||!(/^[1-9]\d*$/).test(a.d))return null;try{const r=bounded(BigInt(a.n),BigInt(a.d));return r.n.toString()===a.n&&r.d.toString()===a.d?r:null;}catch{return null;}}
export function exactIntegerExpression(n){const sign=n<0n?'-':'',s=abs(n).toString();return s.length<16||abs(n)<=9007199254740991n?sign+s:sign+s[0]+'.'+s.slice(1)+'e+'+(s.length-1);}
