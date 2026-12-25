# 逐日 · 天外　Helio Run

**[在线试玩](https://f16599969-coder.github.io/HelioRun/)　·　[离线版下载](https://github.com/f16599969-coder/HelioRun/releases/latest)　·　[飞行手册](说明.md)　·　[商用授权咨询](https://github.com/f16599969-coder/HelioRun/issues/new?template=commercial.md)**

从日蚀峡湾贴着海面起飞，在绯樱天阙点亮花灯，穿过霓虹暴雨和熔岩遗庭，最后飞入无相天门。主菜单点「开始挑战」从第一关出发，也可以在「自由飞行」里慢慢看风景。

![无极的双奇点、极速姿态与蚀星蝶皇的两重形态](docs/helio-run.jpg)

**v11.2.0**　11 架战机、15 个主线关卡、45 颗主线星章，还有一场独立的四形态首领战。选「无极」进入「特殊关」，可以把蚀星蝶皇拉进自己的奇点囚笼。

## 操作

| 动作 | 电脑 |
| --- | --- |
| 移动、上升 | WASD 或方向键，空格也可以上升 |
| 开火或使用关卡能力 | 鼠标左键或 J |
| 加速、极速反击 | 按住 Shift 加速，在提示时轻点反击 |
| 大招、无极专属技能 | Q、E |
| 暂停、全屏、静音 | Esc 或 P、F、M |

手机可用屏幕摇杆和右侧按钮。画质菜单提供自动、1080p、1440p 和 4K。初次访问需要联网获取关卡资源。想断网游玩，可以下载离线版，解压后打开 `逐日.html`。

## 本地构建

安装 Node.js 和 npm，在仓库根目录运行以下命令。

```sh
npm ci
npm run web
```

构建会生成可单独打开的 `逐日.html` 和可静态托管的 `双端网页/`。在装有 Python 3 的环境中可用以下命令预览网页版。

```sh
python -m http.server 8080 --directory 双端网页
```

访问 [本地首页](http://localhost:8080/)。`npm run static` 可检查关卡判定和模型数据。游戏运行时使用 Three.js 和 WebGL 2。源码在 `src/`，游戏资源在 `assets/`，独立战机模型在根目录。

## 使用许可

**仅限非商业使用。商用请先[联系作者](https://github.com/f16599969-coder/HelioRun/issues/new?template=commercial.md)并取得书面授权。** 详见 [非商业使用许可](LICENSE)。

Non-commercial use only. Commercial use requires prior written permission from [the author](https://github.com/f16599969-coder/HelioRun/issues/new?template=commercial.md).

第三方作品沿用各自的许可。请查阅[美术与参考](美术与参考.md)、[音效采样与混音](音效采样与混音.md)和 [Three.js 许可](docs/THREE-LICENSE.txt)。
