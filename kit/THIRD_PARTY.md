# Third-party code

The pieces in `src/components/motion/` and `src/components/blocks/` are adapted from
better-design (commit 90c30f7), used under the MIT License below. Each file's header lists
what was changed.

```
MIT License

Copyright (c) 2026 Marvin Kaunda

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Libraries

Nothing in `src/components/scenes/` is adapted from another project: the scenes are
written new. Two of them use libraries, installed from npm at the exact versions in
`package.json` and loaded only by the scene that needs them:

- `scenes/diorama` and `scenes/shapes`: `three` (MIT), `@react-three/fiber` (MIT) and
  `@react-three/drei` (MIT).
- `scenes/shapes`: `@react-three/rapier` (MIT), which brings `@dimforge/rapier3d-compat`
  (Apache-2.0), the Rapier physics engine compiled to WebAssembly.
