# Boyu Wang · 个人学术主页

纯静态网站（HTML + CSS + JS），不需要构建，直接放到 GitHub Pages 仓库根目录即可。

## 文件结构

```
index.html      所有文字内容（中英双语）都在这里
styles.css      颜色、字体、排版（开头的 :root 变量控制全局配色）
script.js       交互：语言切换、菜单、动画、复制微信、灯箱等（一般不用改）
.nojekyll       让 GitHub Pages 原样发布文件
assets/
  cv/                         最新中英文 CV（网页按钮指向这里）
  Boyu_Wang_CV_EN.pdf / _ZH   旧链接路径的副本，保证以前分享出去的链接仍然可用
  Boyu_Wang_Portrait_arch.webp 首页拱形照片（由原图裁切）
  Boyu_Wang_Portrait.jpg      原图，用作社交分享预览图
  logos/  fonts/  以及各项目图片、视频
```

## 怎么改文字

每段文字都是成对出现的英文 / 中文：

```html
<span lang="en">Education</span><span lang="zh-CN">教育经历</span>
<p lang="en">英文段落……</p>
<p lang="zh-CN">中文段落……</p>
```

改哪种语言就改对应的那一个，**两种都要保留**，否则切换语言后会空白。
`index.html` 里每个栏目前都有中文注释（如 `<!-- 01 Education / 教育经历 -->`），按注释找位置。

- 自我介绍：搜索 `自我介绍`
- 研究兴趣：搜索 `class="interests"`
- 邮箱：搜索 `wangbeyond2023@163.com`（首屏和页脚各一处）
- 微信号：搜索 `A15234024959`（`data-wechat` 属性和显示文字两处）

## 更新 CV

用新 PDF 覆盖 `assets/cv/Boyu_Wang_CV_EN.pdf` 和 `assets/cv/Boyu_Wang_CV_ZH.pdf`，文件名保持不变即可。
如果想让旧链接也指向新版，同时覆盖 `assets/` 下同名的两个文件。
上线后若看到的还是旧版，用无痕窗口打开或在链接后加 `?v=2` 检查（浏览器缓存）。

## 更换图片 / 视频

- 首页照片：替换 `assets/Boyu_Wang_Portrait_arch.webp`，建议竖图、比例约 0.68（宽:高），人物居中、脸在上 1/3。
- 项目图片：放进 `assets/`，在 `index.html` 里改对应 `<img src="...">`；同时改 `alt`（英文）和 `data-alt-zh`（中文）说明。
- MyDesk 图集：每个缩略按钮的 `data-src`、`data-cap-en/zh`、`data-alt-en/zh` 一起改。
- 视频：替换 `assets/Isaac_Sim_Dual_Arm_Demo.mp4` 和封面 `assets/Isaac_Sim_Poster.webp`。视频建议 H.264 MP4、10 MB 以内。

## 新增论文 / 项目 / 荣誉

- **论文状态**：DreamTraj 的 “Accepted / 已录用” 和 PACT 的 “Under review / 在投” 都是 `<span class="badge">`；PACT 有了 arXiv 或项目主页后，仿照 DreamTraj 在它下面加一个 `<div class="links">` 按钮组。
- **论文**：复制 `<article class="pub reveal">…</article>` 整块，粘贴到下方并修改。BibTeX 区块的 `id` 和按钮的 `aria-controls` 要改成新的同名值。
- **有图片的项目**：复制一个 `<article class="project reveal">…</article>`。想让图片在左边，给 article 加 `is-flipped`。
- **纯文字项目**：复制 `<article class="project-card reveal">…</article>`，放进 `<div class="project-pair">` 里（两张并排）。
- **荣誉**：复制一行 `<li class="reveal">…</li>`。
- 不要放没有真实链接的按钮（Scholar、Code 等），有了再加。

## 改颜色 / 字体

`styles.css` 开头 `:root` 里：`--indigo` 靛蓝、`--mist` 雾蓝、`--orange` 暖橙、`--paper` 背景色。
标题字体 Newsreader，正文 Manrope，均已本地化在 `assets/fonts/`（附 OFL 许可证）。

## 发布到 GitHub Pages

1. 打开仓库 `boyu-wang2024/boyu-wang2024.github.io`。
2. 把本文件夹内的 **全部内容**（包括 `.nojekyll`）上传到仓库根目录，覆盖同名文件，Commit。
3. Settings → Pages → Source 选 *Deploy from a branch*，分支 `main`，目录 `/(root)`。
4. 等 Actions 显示绿色对勾（约 1 分钟），访问 https://boyu-wang2024.github.io/ 。

本地预览：在本文件夹运行 `python3 -m http.server`，然后打开 http://localhost:8000 。

## 小功能说明

- 默认英文；右上角切换中文，会记住选择。链接加 `?lang=zh` 可直接打开中文版。
- 入场动画每个标签页只自动播放一次；首屏照片右下角“重播动画”可再看。系统开启“减少动态效果”时不播放任何动画，内容照常显示。
- 首屏机械臂由 `script.js` 实时驱动：静止姿态是 `REST`（肩、肘、腕三个角度），入场起始姿态是 `START`；轻微摆动和跟随鼠标的幅度在 `tickArm` 里调。左下角 q 是三个关节的实时角度。
- 轨迹线上的橙色追踪点每 7.5 秒走一遍（`TRACE_EVERY`），经过位姿标记时会闪一下。
- 页脚的小机械臂进入视野时展开，鼠标移上去会点头。
- 首屏或页脚不在屏幕内时动画自动暂停，不额外耗电。
