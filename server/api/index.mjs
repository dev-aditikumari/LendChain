// Vercel runs this file as the API. The server is compiled to dist/ by `npm run build`.
import compiled from "../dist/serverless.js";

export default compiled.default ?? compiled;
