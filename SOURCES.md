# 设计与素材来源

## 参考与独立实现

参考了吮指原味小P的[手势跨年视频](https://www.douyin.com/video/7722984724033538789)与 [flight-to-2027](https://github.com/cccwinp/flight-to-2027) 展示的手势交互和跨年主题。该仓库标示 CC BY-NC-SA 4.0。

此包为星潮独立版本。海湾着色器、烟花粒子、时间线、手势判定、编辑工具及界面为本项目编写。未打包原仓库的演出脚本、画面、标识和原曲。早期基于原仓库的参考版独立保留，与此包分开。

## 识别

- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304) 版本 0.10.22-rc.20250304。包含原始 ESM 模块、两套 WASM 和加载器。许可文本见 assets/mp/LICENSE。
- [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) 的 [float16 模型](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)，随包保存为 assets/mp/hands.task。
- [MediaPipe 公开测试文件清单](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/testdata/vision/BUILD) 中的手势样例仅用于本地验证。未将手部测试片段或使用者的摄像头画面放入本包。

## 图像和声音

海湾远景由两张夜景照片与程序化天空、海面、城市灯光合成。

- 银河结构采用 NASA 科学可视化工作室的 [Deep Star Maps 2020](https://science.nasa.gov/svs/deep-star-maps-2020/)，由 Ernie Wright（USRA）制作。Gaia DR2 星表署名为 Gaia team / ESA。制作时把 [4096 × 2048 银河坐标 EXR](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004800/a004851/starmap_2020_4k_gal.exr) 转为单通道对数亮度，保存在 assets/galaxy.r8。渲染使用本项目的颜色、亮星、闪烁与海湾方向设定，不对应某个观测日期或地点。
- [Shibin Joseph 的跨海桥](https://unsplash.com/photos/a-large-bridge-over-a-body-of-water-at-night-z4mLlmfDzbw)
- [Youssef Mubarak 的城市夜景](https://unsplash.com/photos/city-skyline-with-illuminated-bridge-at-night-1bXXosqAX30)
- 14 张示例照片的逐张摄影署名与原图页面见 assets/photos/credits.txt。摄影素材按 [Unsplash License](https://unsplash.com/license) 使用。

《第一束光》为星潮项目制作的配乐，此版使用审稿通过的 18 秒片段。烟花音效使用项目生成的声音素材，按各束烟花的时间、位置与距离在立体声中编排。两条音轨独立控制。另换照片和歌曲时请使用自己有权使用的素材。