# Curved Motion V0.1

用桌面浏览器打开 index.html，即可离线播放内置的 3 秒循环 MP4。保留同目录的 app.js 与 style.css。通过 HTTP 提供页面时从 assets/test-video.mp4 加载素材，直接打开文件时使用同一 MP4 的内嵌副本。

Open Local Video 可替换为浏览器支持的本地视频。Processed 显示弧形网格，Original 显示原片，Split 左侧显示原片、右侧显示处理结果。预览保留源视频比例。

播放按钮只控制视频。Motion 控制程序化摇摆。暂停视频并保持 Motion 开启即可观察独立摇摆。Freeze Colors 固定采样画面；Sync to Video 让形体使用视频时间，便于重复观察同一帧。开启同步后，暂停视频也会暂停形体。

Geometry 控制共享二次曲线的网格。Motion 提供四种运动模式。Appearance 控制颜色与轮廓。Sampling 可切换高质量缩小采样和最近邻中心采样。像素参数按 1920 参考宽度缩放。高密度网格下实际帧率受设备和设置影响。

Reference、Textile、Soft Wave、Graphic 提供四组起点。Save JSON 和 Load JSON 保存与恢复四组参数；Reset 恢复 Reference 默认参数。所有处理均在本地完成。

## GitHub Pages

将压缩包解压，把 index.html、app.js、style.css 和 assets 文件夹一起放在仓库根目录。到 Settings → Pages，选择 Deploy from a branch，然后选择存放代码的分支和 /(root)，保存后打开 GitHub 提供的网址。

Open Local Video 通过浏览器的对象 URL 读取访客选择的文件。素材仅供当前页面使用，刷新后恢复示例。Record preview 录制当前预览画面，按 Stop & download 将无声视频保存到本机，格式由浏览器决定。
