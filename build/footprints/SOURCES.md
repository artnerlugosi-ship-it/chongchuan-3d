# 崇川建筑轮廓数据

以下署名适用于 `data/footprints.json` 和 `data/extension.json` 及使用这两份数据渲染的场景。处理后的建筑轮廓数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

- © [Overture Maps Foundation](https://docs.overturemaps.org/attribution/)。使用 [Buildings](https://docs.overturemaps.org/guides/buildings/) 2026-11-18.0 版的 [PMTiles](https://tiles.overturemaps.org/2026-11-18.0/buildings.pmtiles) 第 14 级 `building` 图层。
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。建筑图层内有 20,392 条记录的轮廓来自 OSM。扩展部分另按 Geofabrik 江苏省 OSM 提取数据中的崇川区边界筛选。
- Qian Shi、Jiajun Zhu、Zhengyu Liu、Haonan Guo、Mengxi Liu、Zihong Liu 和 Xiaoping Liu（2023），[A first high-quality vector data of buildings in East Asian countries based on a comprehensive large-scale mapping framework](https://doi.org/10.5281/zenodo.8174931)，Zenodo，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。121,158 条记录的轮廓来自该数据集，经 Overture Maps 整合。

## 范围和处理

`footprints.json` 覆盖东经 120.72°–120.99°、北纬 31.90°–32.14° 的矩形，含周边城区，共 136,177 条。`extension.json` 补入东经 120.725°–121.085°、北纬 31.784°–32.15° 中位于原矩形外且轮廓顶点平均位置在崇川区边界内的 6,373 条。按同一位置判定方法，两份文件合计 90,720 条在崇川区内。以上数字是渲染前的轮廓数，不能视作实有建筑普查数。

每条为 `[估算高度（米）, [[经度,纬度], …]]`。从矢量瓦片坐标转为 WGS84，经纬度保留六位小数。去掉地下建筑，同一记录在多个瓦片出现时保留面积最大的外环，去掉重复闭合点。忽略内院孔洞与多面对象的其他部分。瓦片量化、边缘截断、影像年份和自动提取误差都会影响外形与覆盖范围。两份文件分别有 586 和 2 条带楼层数，按每层 3.2 米估高，其他记录的高度值为 0，表示缺失。来源没有给出逐栋实测高度。

## 重建

在此目录运行 `python extract.py` 和 `python extract.py --extension`。需要 Python 3.10+ 及 requests，后者另需 Shapely 和主项目从 OSM 提取的 `build/features.pkl`。脚本只读取所需的 PMTiles 字节范围，缓存到当前目录的 `*.bin`。若需更换数据版本，请在新目录运行，避免混用缓存。运行 `python check.py` 可核查轮廓有效性和区内记录数量。浏览成品时不依赖这些编译脚本或网络。
