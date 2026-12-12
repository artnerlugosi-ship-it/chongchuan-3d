# 云游崇川 · Chongchuan 3D

沿濠河看老城，飞过唐闸的纱厂和狼山的支云塔，最后在紫琅湖畔等大剧院亮灯。用浏览器探索江苏南通市崇川区的 **8 个漫游站点**，可自由移动、自动飞行，或在同一视角切换晴昼、夕照和夜景。

**[下载离线漫游][app]**　·　**[下载 60 秒演示片][demo]**　·　**[全部发布文件][release]**

[![云游崇川的实景渲染片段，点击下载完整演示](Tour.webp)][demo]

> 下载 `Chongchuan.html` 后，用支持 WebGL 2 的桌面版 Chrome 或 Edge 打开。无需安装、联网或申请地图密钥。先点下方的「自动漫游」，途中拖动画面就能自己控制视角。

## 成品与下载

| 文件 | 内容 |
| --- | --- |
| [Chongchuan.html][app] | 单文件交互版。模型、地表、动态水面、船只、灯光和渲染库均已内嵌 |
| [Chongchuan-demo.mp4][demo] | 60 秒中文操作演示，1920 × 1080，30 fps，配原创器乐《江潮入城》 |
| [Chongchuan.glb][city] | 全景静态模型，276 个网格，1,590,420 个三角面。分组保留街区、桥面和地标，浏览器动态效果仅在交互版中提供 |
| [Landmarks.zip][parts] | 8 组独立地标模型，均位于各自的本地原点，带法线和顶点色 |
| [Chongchuan-data.zip][data] | 从源码运行所需的崇川场景数据、地表纹理和建筑轮廓。只体验漫游可跳过 |
| [Cover.png](Cover.png) | 浏览器渲染的静态封面 |

[data]: https://github.com/artnerlugosi-ship-it/chongchuan-3d/releases/download/v1.0.0/Chongchuan-data.zip
[app]: https://github.com/artnerlugosi-ship-it/chongchuan-3d/releases/latest/download/Chongchuan.html
[demo]: https://github.com/artnerlugosi-ship-it/chongchuan-3d/releases/latest/download/Chongchuan-demo.mp4
[city]: https://github.com/artnerlugosi-ship-it/chongchuan-3d/releases/latest/download/Chongchuan.glb
[parts]: https://github.com/artnerlugosi-ship-it/chongchuan-3d/releases/latest/download/Landmarks.zip
[release]: https://github.com/artnerlugosi-ship-it/chongchuan-3d/releases/latest

**片中操作**　00:05 旋转与缩放 · 00:10 区域地图 · 00:14 地标定位 · 00:19 自动漫游 · 00:30 地标特写 · 00:45 昼夜切换 · 00:55 濠河夜景

## 操作

底部从濠河古城出发，依次是狼山支云塔、钟楼与谯楼、文峰塔、唐闸大生纱厂、南通体育场、紫琅湖大剧院和长江岸线。打开地标标注还能直达电视塔和光孝塔。区域地图内的「俯瞰濠河全景」可查看环城水系。

- 左键拖动旋转和俯仰，右键或 Shift 加拖动平移，滚轮缩放。双击地面移动到该处，目标点限制在本地场景范围内。
- 触屏可单指旋转、双指缩放或移动，底部地标栏可以横向滑动。
- 左右方向键切换站点，空格控制自动漫游。手动拖动会接管镜头。
- R 回当前站，L 标注，M 区域地图，F 全屏，H 隐藏或显示界面，Esc 退出漫游和隐藏模式。鼠标点指南针可回正北。
- GLB 导入 Blender 后可按名称选择重点地标。总模型跨度接近 48 公里，若显示不全，请调大视图的裁剪结束距离至 100,000 米，选择单个地标并用小键盘句点聚焦。独立地标包更适合局部编辑。

## 精度和范围

以 WGS84 的东经 120.86°、北纬 32° 为局部原点。水平单位为米。X 向东，Y 向上，Z 向南。平面近似换算使用 X = (经度 − 120.86) × 94492，Z = (32 − 纬度) × 110891。经纬度显示为视点目标的近似位置，高度显示相机相对场景基准面的高度。

先取崇川区和周边的建筑轮廓，结合区界、岸线、地标占地和面积过滤。场景数据库保留 91,427 个轮廓，包括邻区衔接带。渲染和 GLB 导出时，另避开电视塔基座附近的 4 个小体块。建筑按街区分块显示。数据库中 585 个轮廓有层数可推算高度，大部分根据用途、面积和街区特征估高。外墙、屋顶、行道树、庭院及灯光采用程序化表达。老城院落、工业区和新开发片区可能有缺漏或年代差异。

滨江五山使用高程网格，经过降噪、局部高差调整和塔基地面整平，其余城区以平面近似。区域图采用开源地图边界，外围为背景。船只、灯光和时间为演示效果。作品用于城市景观展示，不能用于工程测量、导航、界址认定或逐栋现状核实。

## 数据与出处

- 道路、桥梁、水系、分区、地标和部分建筑来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，经 [Geofabrik 江苏提取包](https://download.geofabrik.de/asia/china/jiangsu.html) 取得。使用 2026 年 12 月 11 日的提取包。相关衍生地理数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供，可从交互版信息面板导出。
- 建筑底图使用 [Overture Maps Foundation](https://docs.overturemaps.org/attribution/) 2026-11-18.0 Buildings。包括 OSM 和 [Qian Shi 等人的东亚建筑轮廓数据，2023](https://doi.org/10.5281/zenodo.8174931)，后者按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授权。裁剪、简化、去重、分区和高度推算见 [处理说明](build/footprints/SOURCES.md)。
- Mapzen [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/)，2026 年 12 月 12 日读取。SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey. 详见 [Tilezen 地形署名](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。
- 造型和地理参考包括[文旅部濠河景区](https://sjfw.mct.gov.cn/site/dataservice/culdetails?curId=10&id=34861)、[南通市文峰塔介绍](https://en.nantong.gov.cn/2018-07/17/c_255965.htm)、[广教寺](https://www.ntfjw.com/nd.jsp?id=310)、[天宁寺](https://www.ntfjw.com/nd.jsp?id=311)、[南通钟楼和谯楼](https://zh.wikipedia.org/wiki/南通钟楼和谯楼)、[大生纱厂](https://m.zhangjianyanjiu.org/nd.jsp?id=437)、[电视塔](https://zh.wikipedia.org/wiki/南通电视塔)、[南通大剧院建筑设计](https://www.archdaily.cn/cn/1025713/nan-tong-da-ju-yuan-bei-jing-jian-yuan-plus-bao-luo-star-an-de-lu-plus-bo-si)、[南通体育场屋盖](https://www.taiyokogyo.com.cn/index.php/2024/08/23/nantong-stadium/)。所有地标为几何重建和近似表达。
- [Three.js r160](https://github.com/mrdoob/three.js/releases/tag/r160) 使用 [MIT 许可](vendor/three-LICENSE.txt)，已包含在源码及离线文件中。

## 从源码运行

仓库只保留源码、预览和离线渲染所需的小型运行库。处理后的崇川场景数据单独放在发行版中。无需下载江苏全省地图、原始瓦片或开发工具依赖包。

克隆仓库后，在项目根目录执行以下命令。第一步使用 Python 3.10 或更高版本下载数据并校验 SHA-256。第二步用 Node.js 22 或更高版本生成网页，无需安装 npm 依赖。

```sh
python build/fetch-data.py
node package.cjs
```

也可手动下载 [Chongchuan-data.zip][data]，将压缩包内的 `data/` 解压到与 `src/` 同级的位置，然后直接执行 `node package.cjs`。

双击生成的 `Chongchuan.html` 即可漫游。开发时可执行 `python -m http.server 8030 --bind 127.0.0.1`，在浏览器打开 <http://127.0.0.1:8030/>。拆分版的 `index.html` 通过 HTTP 读取相对路径下的数据。

### 重制演示片

准备桌面版 Chrome、Node.js 和 Python。Chrome 安装在非 Windows 默认路径时，将环境变量 `CHROME_PATH` 设为浏览器可执行文件的完整路径。先构建网页，再执行以下命令。

```sh
npm install
python -m pip install numpy scipy
python build/score.py
node build/demo.cjs
```

[配乐脚本](build/score.py) 合成立体声 WAV，无需外部采样。[镜头脚本](build/demo.cjs) 驱动网页中的三维场景和控件，逐帧渲染并封装为 `Chongchuan-demo.mp4`。执行 `node build/verify.cjs` 可单独检查鼠标操作、离线加载与自动飞行。

### 导出模型

```sh
node build/export-landmarks.cjs
python -m pip install Pillow
python build/atlas.py
node build/export-city.cjs
```

第一步生成独立地标和压缩包，后三步用于总模型。安装 npm 依赖后可运行 `node build/check-glb.cjs` 检查导出结果。

**可选的数据更新**　如使用发行版的数据包，可跳过这一步。准备 Python 3.12+、osmium、Shapely 2、Pillow、NumPy、SciPy、opencv-python 和 requests。将江苏 OSM 提取文件保存为 build/jiangsu.osm.pbf，运行 `python build/extract.py` 与 `python build/terrain.py`。按 build/footprints/SOURCES.md 更新建筑数据，执行 `python build/bake.py` 和 `python build/lamps.py` 后重新打包。不要载入外部提供的 pickle 文件。更换数据版本后地标坐标和地形需重新核对。

## 许可与署名

- 本项目原创代码按 [MIT](LICENSE) 开源。Three.js 使用其[随附许可](vendor/three-LICENSE.txt)。
- 作者原创的地标造型、演示画面和配乐按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 提供。复用时请署名「云游崇川 · Chongchuan 3D contributors」，附项目与许可链接，并说明所做的修改。
- 地理数据和第三方素材遵循上方列出的各自许可。使用衍生地理数据库或展示渲染画面时，请保留相应的来源和署名。[建筑数据处理记录](build/footprints/SOURCES.md) 包含各来源、裁剪范围和复现步骤。
