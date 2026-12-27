# 解宇航 · 项目作品集

[作品集](https://xyhnwpu.space/portfolio/)　/　[个人主页](https://xyhnwpu.space/)　/　[个人简历](https://xyhnwpu.space/resume/)

这七个静态项目页由 GitHub Pages 发布。首页和各项目从同一域名下的主站复用导航、字体与样式。

| 项目 | 简介 |
| --- | --- |
| [天山风场阵列比选](https://xyhnwpu.space/portfolio/projects/tianshan-wind/) | 用同一组历史风况比较 36 种机位朝向，检查风向误差对发电量的影响。 |
| [联合循环电站出力估计](https://xyhnwpu.space/portfolio/projects/combined-cycle/) | 用 9,527 条运行记录比较回归模型，复查高温工况和异常残差。 |
| [CFM56-7B 涡扇发动机](https://xyhnwpu.space/portfolio/projects/cfm56-7b/) | 十组整机装配、双转子示意和 [高压压气机详解](https://xyhnwpu.space/portfolio/projects/cfm56-7b-hpc/)。 |
| [气体动力学计算系统](https://xyhnwpu.space/portfolio/projects/gas-dynamics/) | 涵盖气动函数、斜激波和锥形流场等七个模块，支持在线计算。 |
| [不锈钢蟋蟀拼装模型](https://xyhnwpu.space/portfolio/projects/cricket-metal-model/) | 完成 28 个平板零件的参数化建模与虚拟装配。 |
| [六路竞赛抢答器](https://xyhnwpu.space/portfolio/projects/quiz-buzzer/) | 用单片机实现六路输入锁存、计时与报警，在实物板上验证。 |
| [ROS 响应性递药水凝胶](https://xyhnwpu.space/portfolio/projects/ros-hydrogel/) | 国家级大学生创新训练计划项目，参与材料制备、表征与实验记录。 |

## 能源项目

两个项目均为 AI 辅助开发的个人研究。打开项目页可以查看对照实验并导出 CSV，手机和省流量模式下展示两张模型图，保留交互分析。电脑端打开三维演示时再加载 simulation.html，渲染失败时回退到模型图。数据与回归树保存在各目录的 data.js，交互逻辑位于 analysis.js。两页共用 assets/css/energy.css 和 assets/js/energy.js。

- 天山风场使用 [Open-Meteo](https://open-meteo.com/en/docs/historical-weather-api) 提供的 [ERA5](https://doi.org/10.24381/cds.adbb2d47) 历史再分析风况。Generated using Copernicus Climate Change Service information (2019–2025). Neither the European Commission nor ECMWF is responsible for downstream use. 站点仅展示假想机位、模拟发电量和敏感性分析。地形源于 Terrain Tiles on AWS，SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey. 环境和地表贴图来自 [Poly Haven](https://polyhaven.com/license)（CC0）。
- 联合循环电站使用 P. Tüfekci 与 H. Kaya 的 [UCI Combined Cycle Power Plant](https://doi.org/10.24432/C5002N)（2014）公开数据。仅取一个重排版本，去重、分组并训练回归模型。评估的是当小时的满负荷出力，独立的三维热力模型未用这些记录标定。
- 上述气象与电站数据按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名。Three.js 的 MIT 许可随三维演示页面保留。

## 本地预览

将 [主站仓库](https://github.com/xie5623/xie5623.github.io) 放在站点根目录，将本仓库内容放在根目录的 portfolio 子目录，在站点根目录运行 python -m http.server 8000 --bind 127.0.0.1，然后访问 http://127.0.0.1:8000/portfolio/ 。项目页使用相对路径，修改作品集时直接编辑 index.html 与 projects 内相应的页面。
