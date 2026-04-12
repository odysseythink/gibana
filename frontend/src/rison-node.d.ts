declare module 'rison-node' {
  export function encode(value: any): string;
  export function decode(value: string): any;
  const rison: { encode: typeof encode; decode: typeof decode };
  export default rison;
}
