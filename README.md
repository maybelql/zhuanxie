# 智审·明鉴 —— AIGC黑盒专利合规审查与多模态辅助撰写系统

> 降低AI算法专利被驳回风险，缩短专利交底书撰写时间，提供实时对齐最新政策的合规审查能力

## 🎯 目标用户与核心价值

- **目标用户**：高校AI科研团队、AI初创企业、专利代理师
- **核心价值**：
  - 降低AI算法专利被驳回风险（预估降低驳回率30%以上）
  - 缩短专利交底书撰写时间（从数天压缩至数小时）
  - 提供实时对齐最新政策的合规审查能力
  - 通过可视化批注帮助用户理解审查要求

## 🏗️ 系统架构

```
[ Web 前端工作台 (Next.js 16 + React 19 + Tailwind CSS) ]
├── 多模态资产上传区 (图片拖拽、代码粘贴、PDF上传)
├── 拓扑架构可视化看板 (React Flow)
├── 智能草稿编辑器 (TipTap富文本 + SSE流式输出 + 侧边栏批注)
├── 合规风险仪表盘 (雷达图 + 趋势折线图)
└── 模型配置面板
│
▼ (RESTful API / SSE)
│
[ Python FastAPI API 网关 & 业务逻辑层 ]
├── 路由分发 & JWT鉴权
├── OpenAPI 自动文档
└── 请求限流与参数校验 (Pydantic)
│
▼
[ Agent 核心引擎层 (LangGraph) ]
├── Agent 1: 逆向推导专家 (Vision解析 + 代码分析 + 草稿生成)
├── Agent 2: 合规风控审查员 (RAG检索 + 多维审查 + 风险标注)
└── 双Agent协同机制 (撰写→审查闭环)
│
▼
[ 数据持久化与向量层 ]
├── PostgreSQL: 用户、项目、草稿、审查历史
├── Qdrant: 专利审查指南向量检索
├── Redis: 语义缓存 + Celery任务队列
└── MinIO: 用户上传资产文件
```

## 🛠️ 技术栈

### 前端

| 技术                    | 版本     | 用途                                 |
| --------------------- | ------ | ---------------------------------- |
| Next.js               | 16     | React全栈框架 (App Router + Turbopack) |
| React                 | 19     | UI框架                               |
| Tailwind CSS          | v4     | 原子化CSS                             |
| Shadcn UI             | latest | 组件库                                |
| React Flow            | v12+   | 算法架构拓扑图渲染与交互编辑                     |
| TipTap                | v2+    | 基于ProseMirror的富文本编辑器               |
| Recharts              | latest | 合规风险仪表盘数据可视化                       |
| Zustand               | latest | 轻量级状态管理                            |
| React Hook Form + Zod | latest | 类型安全的表单校验                          |

### 后端

| 技术             | 版本     | 用途                    |
| -------------- | ------ | --------------------- |
| FastAPI        | 0.115+ | 异步Web框架，自动生成OpenAPI文档 |
| SQLAlchemy     | 2.0+   | 异步ORM                 |
| LangGraph      | 0.4+   | 状态机驱动的Agent工作流编排      |
| LangChain      | 0.3+   | AI工具封装                |
| LlamaIndex     | 0.12+  | RAG索引管理               |
| Celery + Redis | 5.x    | 异步任务队列                |
| OpenTelemetry  | 1.x    | 可观测性                  |

### AI模型合规策略

| 功能场景       | 首选模型        | 备选模型 |
| ---------- | ----------- | ---- |
| 多模态解析（架构图） | 豆包          | kimi |
| 代码分析       | DeepSeek-V3 | -    |
| 合规推理与RAG   | DeepSeek-V3 | -    |
| 专利文本生成     | DeepSeek-V3 | -    |

### 数据层

| 技术         | 用途              |
| ---------- | --------------- |
| PostgreSQL | 关系型数据存储         |
| Qdrant     | 向量数据库（专利审查指南检索） |
| Redis      | 缓存 + 消息队列       |
| MinIO      | 对象存储            |

## 📁 项目结构

```
├── frontend/                    # 前端 Next.js 项目
│   ├── src/
│   │   ├── app/                 # App Router 页面
│   │   │   ├── (auth)/          # 登录/注册
│   │   │   ├── projects/        # 项目管理
│   │   │   ├── editor/[id]/     # 草稿编辑器
│   │   │   └── dashboard/       # 合规仪表盘
│   │   ├── components/          # 组件
│   │   │   ├── ui/              # Shadcn UI 基础组件
│   │   │   ├── topology/        # React Flow 拓扑可视化
│   │   │   ├── editor/          # TipTap 富文本编辑器
│   │   │   ├── dashboard/       # Recharts 合规仪表盘
│   │   │   └── layout/          # 应用布局
│   │   ├── stores/              # Zustand 状态管理
│   │   ├── hooks/               # 自定义 Hooks
│   │   ├── types/               # TypeScript 类型定义
│   │   ├── schemas/             # Zod 校验模式
│   │   └── lib/api/             # API 客户端
│   └── package.json
│
├── backend/                     # 后端 FastAPI 项目
│   ├── app/
│   │   ├── main.py              # FastAPI 入口
│   │   ├── config.py            # 配置管理
│   │   ├── api/v1/              # API 路由 (auth/projects/assets/drafts/reviews)
│   │   ├── core/                # 安全/异常/中间件
│   │   ├── models/              # SQLAlchemy 数据模型
│   │   ├── schemas/             # Pydantic Schema
│   │   ├── agents/              # LangGraph Agent
│   │   │   ├── reverse_engineering/  # Agent 1: 逆向推导
│   │   │   └── compliance_review/    # Agent 2: 合规审查
│   │   ├── tasks/               # Celery 异步任务
│   │   ├── db/                  # 数据库会话
│   │   └── services/            # 业务逻辑
│   ├── alembic/                 # 数据库迁移
│   ├── requirements.txt
│   └── Dockerfile
│
├── docker-compose.yml           # 容器编排
├── .env.example                 # 环境变量模板
└── .gitignore
```

## 🚀 快速开始

### 前置条件

- Node.js >= 18
- Python >= 3.11
- Docker & Docker Compose (用于启动数据库等中间件)
- Git

### 1. 克隆项目

```bash
git clone https://github.com/<your-username>/patent-review-system.git
cd patent-review-system
```

### 2. 使用 Docker Compose 启动中间件

```bash
docker compose up -d postgres redis qdrant minio
```

这将启动以下服务：

- PostgreSQL: `localhost:5432` (用户名: postgres, 密码: postgres, 数据库: patent\_review)
- Redis: `localhost:6379`
- Qdrant: `localhost:6333`
- MinIO: `localhost:9000` (控制台: `localhost:9001`)

### 3. 后端配置与启动

```bash
cd backend

# 创建虚拟环境
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/macOS
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填写 AI 模型 API 密钥等配置

# 执行数据库迁移
alembic upgrade head

# 启动开发服务器
uvicorn app.main:app --reload --port 8000
```

API 文档访问：`http://localhost:8000/docs`

### 4. 前端配置与启动

```bash
cd frontend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env.local

# 启动开发服务器
npm run dev
```

前端访问：`http://localhost:3000`

### 5. 启动 Celery Worker（可选，用于异步审查任务）

```bash
cd backend
celery -A app.tasks.celery_app:celery_app worker --loglevel=info
```

### 一键启动（Docker）

```bash
docker compose up -d
```

## ⚙️ 环境变量说明

### 后端环境变量 (backend/.env)

| 变量名                | 说明                 | 默认值                                                                   |
| ------------------ | ------------------ | --------------------------------------------------------------------- |
| `DATABASE_URL`     | PostgreSQL 异步连接字符串 | `postgresql+asyncpg://postgres:postgres@localhost:5432/patent_review` |
| `REDIS_URL`        | Redis 连接字符串        | `redis://localhost:6379/0`                                            |
| `QDRANT_URL`       | Qdrant 连接地址        | `http://localhost:6333`                                               |
| `MINIO_ENDPOINT`   | MinIO 端点           | `localhost:9000`                                                      |
| `JWT_SECRET_KEY`   | JWT 签名密钥           | ⚠️ 生产环境必须修改                                                           |
| `DOUBAO_API_KEY`   | 豆包模型 API 密钥        | -                                                                     |
| `KIMI_API_KEY`     | Kimi 模型 API 密钥     | -                                                                     |
| `DEEPSEEK_API_KEY` | DeepSeek 模型 API 密钥 | -                                                                     |
| `CORS_ORIGINS`     | CORS 允许的前端域名       | `["http://localhost:3000"]`                                           |

### 前端环境变量 (frontend/.env.local)

| 变量名                   | 说明        | 默认值                            |
| --------------------- | --------- | ------------------------------ |
| `NEXT_PUBLIC_API_URL` | 后端 API 地址 | `http://localhost:8000/api/v1` |

## 🤖 Agent 工作流

### Agent 1：逆向推导专家

1. **Vision解析**：上传模型架构图，提取拓扑结构
2. **人机协同确认**：React Flow 渲染拓扑，用户确认/修正
3. **代码分析**：解析核心模块，与视觉拓扑交叉验证
4. **技术效果推断**：基于架构特征推断可能的技术效果
5. **草稿生成**：依据专利交底书标准模板生成结构化草稿

### Agent 2：合规风控审查员

1. **文本切片**：按段落/章节切分草稿内容
2. **RAG召回**：向量库匹配最新审查指南
3. **多维度审查**：数据合规 / 黑盒披露 / 创造性 / 发明人合规 / 权利要求
4. **风险标注**：返回精准修改位置与法条对照

## 📊 数据库模型

- **User**：用户表 (id, email, name, role)
- **Project**：项目表 (id, title, user\_id, status, compliance\_score)
- **Asset**：资产表 (id, project\_id, type, file\_path, extracted\_data)
- **Draft**：草稿表 (id, project\_id, content, version, compliance\_score, annotations)
- **ReviewLog**：审查日志表 (id, project\_id, score\_before, score\_after, model\_used, latency\_ms)

## 📜 开源协议

MIT License

## 🤝 贡献指南

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 发起 Pull Request

