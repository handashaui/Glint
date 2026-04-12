# Glint MVP Pipeline 技术文档

## 目标范围

第一版只验证一条最短闭环：

`Command+G -> macOS 交互式截图 -> Electron Reader 窗口 -> mock OCR -> 前端显示图片和 OCR overlay`

这一版不追求完整阅读器能力，也不要求真实 OCR/真实翻译先上线。核心目标是确认桌面系统能力、Electron/renderer 通信、本地图片读取、Python OCR 服务调用这几段链路都能跑通。

## 1. 全局快捷键触发

技术实现：

- Electron main process 在 `app.whenReady()` 之后注册 `globalShortcut.register('CommandOrControl+G', ...)`。
- 快捷键处理函数只做一件事：调用截图服务，并在拿到有效图片路径后打开 Reader 窗口。
- `will-quit` 时调用 `globalShortcut.unregisterAll()`，避免应用退出后快捷键残留。

关键点：

- 全局快捷键必须放在 main process，不放在 renderer。
- 第一版使用 `CommandOrControl+G`，后续版本应该做成可配置快捷键。
- 如果用户按 Esc 取消截图，截图服务返回 `filePath: null`，main process 静默结束，不弹错误。

## 2. macOS 交互式截图与临时文件

技术实现：

- `ScreenshotService` 使用 Node 的 `execFile` 调用系统命令：

```bash
screencapture -i -x <temp_png_path>
```

- `-i` 表示使用 macOS 原生交互式框选截图。
- `-x` 表示不播放系统截图声音。
- 截图路径由 `TempFileService` 生成，落在系统临时目录，文件名包含时间戳和 UUID。
- 截图命令结束后，通过 `fs.stat(filePath)` 判断文件是否存在且大小大于 0。

关键点：

- 第一版不自己实现截图框选 UI，直接复用 macOS 系统截图能力，风险最低。
- 截图结果不是由 Python 后端生成的，Python 只消费这个图片路径做 OCR。
- 临时文件由 Electron 管理，应用退出时会尝试清理 tracked temp files。

## 3. Electron 窗口跳转与 IPC 边界

技术实现：

- `WindowManager` 负责创建和复用 Reader 窗口。
- `captureFromShortcut()` 拿到 `filePath` 后调用 `windowManager.openImage(filePath)`。
- `openImage()` 内部会 `show()`、`focus()` Reader 窗口，然后通过 `webContents.send('reader:open-image', { filePath })` 把图片路径推给 renderer。
- renderer 不能直接使用 Node 能力，所有桌面能力通过 preload 暴露的 `window.glint` API 访问。

当前 preload 暴露的核心能力：

- `onOpenImage(callback)`：监听 main process 发来的新图片路径。
- `readImageDataUrl(filePath)`：通过 main process 读取本地图片并返回 data URL。
- `runOCR(filePath)`：通过 IPC 触发 Python OCR。
- `captureScreenshot()`：toolbar 点击 New Capture 时复用截图能力。

关键点：

- renderer 只拿到受限 API，不直接拿 Node.js 文件系统权限。
- Electron 的安全边界是 `contextIsolation: true`、`nodeIntegration: false`、`contextBridge`。
- 图片路径是内部管道数据，不直接展示为可任意读文件的能力。

## 4. 图片加载：从 file URL 改成 data URL

技术实现：

- 第一版最初尝试在 renderer 中直接把本地路径拼成 `file://...` 给 `<img>`。
- 在 Vite dev server 页面中，这种方式容易被安全策略或协议限制挡住。
- 当前实现改成 renderer 调用 `window.glint.readImageDataUrl(filePath)`。
- Electron main process 通过 `fs.readFile(filePath)` 读取图片 buffer，再按扩展名生成：

```text
data:image/png;base64,<base64>
```

- renderer 的 `<img>` 只渲染 data URL，不直接访问本地文件系统。

关键点：

- 这不是后端“没有把图片传回前端”，而是 Electron main 到 renderer 的本地文件显示问题。
- OCR 服务仍然接收原始 `filePath`，因为 Python 在本机可以直接读这个文件。
- 图片显示和 OCR 是两条并行消费同一张临时图片的路径。

## 5. FastAPI 服务与 mock OCR

技术实现：

- Electron 启动时会通过 `PythonService.ensureRunning()` 检查 `http://127.0.0.1:8765/health`。
- 如果服务未启动，Electron 使用 `python3 -m uvicorn app:app --host 127.0.0.1 --port 8765` 拉起 FastAPI。
- renderer 调用 `window.glint.runOCR(filePath)` 后，Electron main process 转发到 FastAPI 的 `POST /ocr`：

```json
{
  "image_path": "/tmp/glint-capture-xxx.png"
}
```

- Python 的 `OCRService.run()` 先读取图片真实宽高。
- 当 `.env` 中 `GLINT_USE_MOCK_OCR=1` 时，不加载 PaddleOCR，而是生成一条固定 mock 文本：

```text
We use transformer models to process sequences.
```

- mock OCR 会根据图片尺寸生成 line bbox，并把 line text 拆成 word entries，返回前端需要的 `lines` 和 `words`。

关键点：

- mock OCR 的作用是先验证 UI、IPC、图片坐标和 overlay，不依赖 PaddleOCR 安装。
- 返回结构和真实 OCR 保持一致，所以后续切换真实 PaddleOCR 时，前端不需要重写。
- 当前 word bbox 是按 line bbox 和字符比例近似出来的，足够 MVP 联调，但不是最终准确词框。

## 6. Renderer 状态与 OCR overlay

技术实现：

- `useOCRDocument()` 监听 `onOpenImage`，拿到 `filePath` 后进入 `loading` 状态。
- 它调用 `window.glint.runOCR(filePath)`，拿到 `OCRResponse` 后保存为 `ocrDoc`。
- `ImageCanvas` 负责显示图片，计算图片展示尺寸和原图尺寸之间的 scale。
- `OCRTextOverlay` 根据 `ocrDoc.words` 渲染一层透明 hitbox：

```text
left = bbox.x1 * scale
top = bbox.y1 * scale
width = (bbox.x2 - bbox.x1) * scale
height = (bbox.y2 - bbox.y1) * scale
```

关键点：

- 前端不需要用 CV 判断鼠标在哪个词上，OCR 已经给了 bbox。
- 图片显示尺寸可能被缩放，所以所有 bbox 都必须乘以同一个 scale。
- mock OCR 能验证 overlay 坐标层是否正常，但真实 OCR 后还需要进一步校准 bbox 质量。

## 总结数据流

完整 MVP 数据流：

```text
User presses Command+G
  -> Electron main globalShortcut handler
  -> ScreenshotService executes `screencapture -i -x <temp_path>`
  -> temp PNG is created on disk
  -> WindowManager opens/focuses Reader window
  -> main sends `reader:open-image` with { filePath }
  -> renderer receives filePath through preload API
  -> renderer asks main to read image as data URL
  -> main reads image file and returns data:image/...;base64,...
  -> renderer displays image
  -> renderer calls `runOCR(filePath)`
  -> main forwards request to FastAPI POST /ocr
  -> Python reads image size
  -> if GLINT_USE_MOCK_OCR=1, Python returns mock OCRResponse
  -> renderer stores OCRResponse
  -> ImageCanvas calculates scale
  -> OCRTextOverlay renders word hitboxes on top of the image
```

一句话理解：

图片显示走 `Electron main -> data URL -> renderer`，OCR 识别走 `renderer -> Electron main -> FastAPI -> OCRResponse -> renderer`。两条路径共享同一个 `filePath`，但不要把“图片显示”和“OCR 返回数据”混成一条后端返回图片的链路。

## 下一个版本建议

建议下一版优先做这几件事：

- 接入真实 PaddleOCR，并把 mock/real OCR 切换放到更明确的开发配置里。
- 用 PaddleOCR 原始 polygon 或更准确的 word-level 拆分，减少当前按字符比例估算 bbox 的误差。
- 增加 OCR 调试模式，在图片上显示 line bbox、word bbox、confidence，方便快速定位坐标偏移。
- 把快捷键做成可配置项，避免 `Command+G` 和其他应用习惯冲突。
- 增加截图失败、Python 服务启动失败、OCR 超时的用户可见错误提示。
- 给图片读取加文件大小限制或缩略图策略，避免超大截图转 data URL 时占用过多内存。
- 在 mock OCR 跑稳后，再接 hover 翻译的真实 API 和缓存，不要和真实 OCR 同时引入太多变量。
