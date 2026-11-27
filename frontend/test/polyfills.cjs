// O react-router usa TextEncoder, que o ambiente jsdom do Jest não expõe.
const util = require('node:util');

Object.assign(globalThis, { TextEncoder: util.TextEncoder, TextDecoder: util.TextDecoder });
