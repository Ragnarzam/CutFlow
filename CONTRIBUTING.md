# Contributing to CutFlow

Contributions are welcome. For a bug, describe your operating system, Node version, FFmpeg version, expected behaviour and reproducible steps. Use synthetic or openly licensed test media instead of private footage.

For a proposed feature, open an issue first if the change is substantial. Keep a focused branch, add tests where appropriate, and run:

```sh
npm ci
npm run lint
npm run test:studio
```

For changes to the optional FFmpeg MCP server, run its tests separately from its package directory. Preserve upstream attribution and dependency licensing.

Do not commit media from personal projects, secrets, access tokens, model weights, downloaded dependencies, local agent configuration, or generated exports. Contributions to the original CutFlow source are made under the MIT license. Keep third-party notices intact.
