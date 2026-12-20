# World Hero 3D 模块与物理验收规则

本目录维护博客首页 `/`（及 `/en/`）的《纪念碑谷》风格 3D 场景模块。生产产物不包含任何重型物理引擎，但**所有楼层模板、路径节点与跨层拼接改动都必须通过测试期轻量 3D 物理验证器**（`tests/physics-verifier.ts` + `tests/world-hero.test.ts`）。

## 强制验收规则与验证公式（R1–R5）

本模块采用 **连接点 + Y 轴 90° 旋转（Socket + Rotation）** 拼接架构，包含 5 套黄金比例雕塑感丝带原型（`O` 形镂空中庭、`S` 形 5:8 折梯、`L` 形 5:8 拱廊、`U` 形双半宽大回转平台、`Z` 形桥墩一体转盘悬桥），不含孤立悬浮凉亭。任何新增或修改模板（`src/templates.ts`）、拼接策略（`src/tower.ts`）或角色路径的变更，必须对**全部模板 × 4 种旋转角度**及**20 组随机 8 层（160 段）莫比乌斯拼接**零违规通过以下 5 条规则：

1. **R1 — 小人胶囊体扫掠碰撞与头顶净空（Swept Capsule Collision）**
   - 沿每一段可行走路径（含全部死胡同观景台/凉亭往返分支）以步长 `<= 0.1` 单位连续采样。
   - 碰撞体定义：`radius = 0.19`，垂直包络 `y ∈ [foot + stepOffset, foot + headHeight]`，其中：
     - `stepOffset = 0.38 >= riser + radius × slope`（`0.20 + 0.19 × 0.80 = 0.352`）
     - `headHeight = 0.96`
   - 碰撞体与本层、上层、下层任意实体 AABB（容差 `0.03`）不得重叠；禁止楼梯压头、廊柱挡路、装饰塔擦头或小人膝盖切入踏面。
   - 路径必须在平地与楼梯交界处显式设置梯脚/梯顶过渡节点（不可只连两个平台中心点做斜线插值）。

2. **R2 — 脚下连续踩实检查（Ground Support Continuity）**
   - 每个路径采样点从脚底向下探测，必须在水平范围 `[minX - 0.08, maxX + 0.08] × [minZ - 0.08, maxZ + 0.08]` 内命中至少一个 `walkable !== false` 实体，且其顶面 `maxY ∈ [y - 0.24, y + 0.22]`。
   - 禁止小人凌空踏步或陷入平台/阶梯内部。

3. **R3 — 平台接口互斥与转角规则（Landing Port Exclusivity）**
   - 标准单格平台（`1.0 × 1.0`）的四条水平边（`+X / -X / +Z / -Z`）**每条边最多连接一部楼梯**。
   - 换层连接处必须满足 `incomingSide !== outgoingSide`（必须转 90° 或直行，禁止刚上平台就沿原边折返直接压在下层楼梯正上方）；若确需同侧折返，必须采用双倍宽大平台由两半边分别承接。

4. **R4 — 楼梯几何规范（Stair Geometry）**
   - 每段楼梯必须严格正交（`dx === 0` 或 `dz === 0`，禁止斜向锯齿梯）。
   - 坡度满足 `rise / run <= 0.85`（约 `<= 40°`），单级踏面深度 `tread >= 0.22`，相邻踏面加 `0.004` 微搭接消除 WebGL 1px 细缝，底面平齐落座当前层基准面。

5. **R5 — 跨层实体 AABB 零穿模（Inter-floor Zero-Clipping）**
   - 相邻楼层（及跨 2 层）全部实体的 3D 世界坐标 AABB 两两检测，在容差 `0.025` 内零重叠。
   - 仅第 0 层生成入口承台，后续模块直接复用上一层的 `exit` 承台，消除重复连接板导致的 Z-fighting。
   - 阶梯统一采用纤细丝带厚度（`0.42`）而非厚重实心楔块，兼顾通透视觉与上下层净空。

## 本地与 CI 验收命令

```sh
npm --prefix tools/world-hero test          # 运行 R1–R5 物理与 Socket+Rotation 拼接验证
npm --prefix tools/world-hero run typecheck # TypeScript 严格类型检查
node scripts/build-world-hero.mjs           # 构建生产静态包（不含 tests/ 物理验证代码）
```

`.github/workflows/deploy.yml` 已接入上述三条命令作为发布门禁；未通过 R1–R5 不允许合入。
