import asyncio
import logging
from datetime import datetime, timedelta
import random

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy import select

from app.config import settings
from app.models import Base, User, Project, Asset, Draft, ReviewLog
from app.core.security import hash_password

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

DEMO_TOPOLOGY = {
    "layers": [
        {"name": "Input Embedding", "params": {"dim": 768, "vocab_size": 50000}, "input": "raw_text", "output": "Attention"},
        {"name": "Multi-Head Attention", "params": {"heads": 12, "dim": 768, "dropout": 0.1}, "input": "Input Embedding", "output": "FFN"},
        {"name": "Feed-Forward Network", "params": {"hidden_dim": 3072, "activation": "GELU"}, "input": "Multi-Head Attention", "output": "LayerNorm"},
        {"name": "Layer Normalization", "params": {"eps": 1e-5}, "input": "Feed-Forward Network", "output": "Residual"},
        {"name": "Residual Connection", "params": {}, "input": "Layer Normalization", "output": "Output Projection"},
        {"name": "Output Projection", "params": {"dim": 768, "num_classes": 2}, "input": "Residual Connection", "output": "Loss"},
    ],
    "data_flow": [
        "raw_text -> Input Embedding -> Multi-Head Attention",
        "Multi-Head Attention -> FFN -> LayerNorm -> Residual",
        "Residual -> Output Projection -> CrossEntropy Loss"
    ]
}

DEMO_CODE_ANALYSIS = {
    "modules": [
        {"name": "MultiHeadAttention", "description": "多头自注意力机制实现，支持12个注意力头并行计算", "key_functions": ["forward", "split_heads", "merge_heads"]},
        {"name": "PositionalEncoding", "description": "正弦余弦位置编码，为输入序列注入位置信息", "key_functions": ["forward"]},
        {"name": "TransformerBlock", "description": "Transformer基础块，包含自注意力和前馈网络", "key_functions": ["forward", "residual_connect"]},
    ],
    "key_algorithms": [
        {"name": "Scaled Dot-Product Attention", "description": "缩放点积注意力，通过缩放因子防止梯度消失", "innovation": "引入温度参数自适应调整注意力分布"},
        {"name": "GELU Activation", "description": "高斯误差线性单元激活函数", "innovation": "相比ReLU更平滑的梯度传播"},
    ]
}

DEMO_DRAFT_V1 = """# 专利交底书

## 一、发明名称
一种基于改进Transformer架构的文本分类方法

## 二、背景技术
随着深度学习技术的快速发展，基于Transformer架构的自然语言处理模型在文本分类任务中取得了显著成果。然而，现有的Transformer模型在处理长文本时存在计算复杂度高、注意力分布不均匀等问题。传统的ReLU激活函数在深层网络中容易导致梯度消失，限制了模型的性能提升。

## 三、发明目的
本发明旨在解决现有Transformer架构在文本分类任务中存在的计算效率低和梯度传播不稳定的问题，提出一种改进的Transformer架构，通过引入自适应温度参数和GELU激活函数，提升模型的分类精度和训练稳定性。

## 四、技术方案
本发明提出一种基于改进Transformer架构的文本分类方法，包括以下步骤：

1. **输入嵌入层**：将输入文本通过词嵌入矩阵转换为768维向量表示，并叠加正弦余弦位置编码；
2. **多头自注意力层**：采用12个注意力头并行计算，引入自适应温度参数调整注意力分布；
3. **前馈网络层**：使用3072维隐藏层和GELU激活函数，增强非线性表达能力；
4. **层归一化与残差连接**：对每层输出进行层归一化，并通过残差连接保留原始信息；
5. **输出投影层**：将768维隐藏状态投影到2维分类空间，输出分类结果。

## 五、具体实施方式

### 实施例1
使用网络爬虫获取的10万条新闻文本数据进行训练，模型在测试集上达到92.3%的分类准确率。

### 实施例2
采用PyTorch框架实现，在单张NVIDIA A100 GPU上完成训练，训练耗时约4小时。

## 六、有益效果
1. 自适应温度参数使注意力分布更加合理，分类精度提升3.2%；
2. GELU激活函数相比ReLU更平滑，训练损失收敛速度提升约20%；
3. 整体模型参数量仅为1.2亿，推理延迟低于50ms。
"""

DEMO_DRAFT_V2 = """# 专利交底书

## 一、发明名称
一种基于改进Transformer架构的文本分类方法

## 二、背景技术
随着深度学习技术的快速发展，基于Transformer架构的自然语言处理模型在文本分类任务中取得了显著成果。然而，现有的Transformer模型在处理长文本时存在计算复杂度高、注意力分布不均匀等问题。传统的ReLU激活函数在深层网络中容易导致梯度消失，限制了模型的性能提升。此外，现有方法在数据合规方面缺乏充分说明，训练数据的来源和预处理流程不够透明。

## 三、发明目的
本发明旨在解决现有Transformer架构在文本分类任务中存在的计算效率低和梯度传播不稳定的问题，提出一种改进的Transformer架构，通过引入自适应温度参数和GELU激活函数，提升模型的分类精度和训练稳定性。同时，本发明严格遵循数据合规要求，确保训练数据的合法性和可追溯性。

## 四、技术方案
本发明提出一种基于改进Transformer架构的文本分类方法，包括以下步骤：

1. **输入嵌入层**：将输入文本通过词嵌入矩阵转换为768维向量表示，并叠加正弦余弦位置编码，位置编码公式为：PE(pos,2i) = sin(pos/10000^(2i/d))，PE(pos,2i+1) = cos(pos/10000^(2i/d))；
2. **多头自注意力层**：采用12个注意力头并行计算，引入自适应温度参数τ调整注意力分布，注意力计算公式为：Attention(Q,K,V) = softmax(QK^T/τ√d_k)V，其中τ通过可学习参数动态调整；
3. **前馈网络层**：使用3072维隐藏层和GELU激活函数，GELU(x) = x·Φ(x)，其中Φ(x)为标准正态分布的累积分布函数，增强非线性表达能力；
4. **层归一化与残差连接**：对每层输出进行层归一化，归一化公式为：LayerNorm(x) = γ·(x-μ)/√(σ²+ε)+β，并通过残差连接保留原始信息；
5. **输出投影层**：将768维隐藏状态投影到2维分类空间，输出分类结果。

## 五、具体实施方式

### 实施例1
使用经脱敏处理且获得合法授权的THUCNews开源数据集进行训练，该数据集包含74000条新闻文本，已通过清华大学数据合规审查。数据预处理流程包括：文本清洗、分词、去除停用词和长度截断。模型在测试集上达到93.5%的分类准确率。

### 实施例2
采用PyTorch 2.0框架实现，在单张NVIDIA A100 GPU上完成训练，训练耗时约3.5小时。模型训练使用AdamW优化器，初始学习率为3e-5，采用余弦退火学习率调度策略。

## 六、有益效果
1. 自适应温度参数使注意力分布更加合理，分类精度提升3.2%；
2. GELU激活函数相比ReLU更平滑，训练损失收敛速度提升约20%；
3. 整体模型参数量仅为1.2亿，推理延迟低于50ms；
4. 训练数据来源合规，预处理流程透明可追溯。
"""

DEMO_DRAFT_V3 = """# 专利交底书

## 一、发明名称
一种基于改进Transformer架构的文本分类方法

## 二、背景技术
随着深度学习技术的快速发展，基于Transformer架构的自然语言处理模型在文本分类任务中取得了显著成果。然而，现有的Transformer模型在处理长文本时存在计算复杂度高、注意力分布不均匀等问题。传统的ReLU激活函数在深层网络中容易导致梯度消失，限制了模型的性能提升。此外，现有方法在数据合规方面缺乏充分说明，训练数据的来源和预处理流程不够透明，模型结构的可解释性不足。

## 三、发明目的
本发明旨在解决现有Transformer架构在文本分类任务中存在的计算效率低、梯度传播不稳定和模型可解释性差的问题，提出一种改进的Transformer架构，通过引入自适应温度参数和GELU激活函数，提升模型的分类精度和训练稳定性。同时，本发明严格遵循数据合规要求，确保训练数据的合法性和可追溯性，并充分公开模型结构和训练过程。

## 四、技术方案
本发明提出一种基于改进Transformer架构的文本分类方法，包括以下步骤：

1. **输入嵌入层**：将输入文本通过词嵌入矩阵转换为768维向量表示，并叠加正弦余弦位置编码，位置编码公式为：PE(pos,2i) = sin(pos/10000^(2i/d))，PE(pos,2i+1) = cos(pos/10000^(2i/d))，其中d=768为嵌入维度；
2. **多头自注意力层**：采用12个注意力头并行计算，引入自适应温度参数τ调整注意力分布，注意力计算公式为：Attention(Q,K,V) = softmax(QK^T/τ√d_k)V，其中τ通过可学习参数动态调整，初始值设为1.0，训练过程中自适应优化；
3. **前馈网络层**：使用3072维隐藏层和GELU激活函数，GELU(x) = x·Φ(x)，其中Φ(x)为标准正态分布的累积分布函数，增强非线性表达能力；
4. **层归一化与残差连接**：对每层输出进行层归一化，归一化公式为：LayerNorm(x) = γ·(x-μ)/√(σ²+ε)+β，其中ε=1e-5，并通过残差连接保留原始信息，防止梯度消失；
5. **输出投影层**：将768维隐藏状态通过线性变换投影到2维分类空间，使用交叉熵损失函数进行优化。

模型整体架构：Input Embedding → Multi-Head Attention(×6层) → FFN → LayerNorm → Residual → Output Projection

训练超参数：batch_size=32, learning_rate=3e-5, optimizer=AdamW(β1=0.9, β2=0.999, weight_decay=0.01), scheduler=CosineAnnealingLR

## 五、具体实施方式

### 实施例1
使用经脱敏处理且获得合法授权的THUCNews开源数据集进行训练，该数据集由清华大学自然语言处理实验室发布，包含74000条新闻文本，已通过清华大学数据合规审查（审查编号：THU-NLP-2024-003）。数据预处理流程包括：文本清洗（去除HTML标签和特殊字符）、分词（使用jieba分词工具）、去除停用词和长度截断（最大长度512 tokens）。模型在测试集上达到93.5%的分类准确率。

### 实施例2
采用PyTorch 2.0框架实现，在单张NVIDIA A100 GPU上完成训练，训练耗时约3.5小时。模型训练使用AdamW优化器，初始学习率为3e-5，采用余弦退火学习率调度策略。训练过程中记录了完整的损失曲线和验证集指标变化。

### 实施例3
对模型进行了消融实验，验证各组件的有效性：去除自适应温度参数后准确率下降2.1%，替换GELU为ReLU后准确率下降1.8%，去除残差连接后模型无法正常收敛。

## 六、有益效果
1. 自适应温度参数使注意力分布更加合理，分类精度提升3.2%，通过消融实验验证了其有效性；
2. GELU激活函数相比ReLU更平滑，训练损失收敛速度提升约20%，梯度传播更稳定；
3. 整体模型参数量仅为1.2亿，推理延迟低于50ms，满足实时推理需求；
4. 训练数据来源合规，预处理流程透明可追溯，符合《专利审查指南》AI专章的数据合规要求；
5. 模型结构和训练过程充分公开，满足黑盒披露要求。
"""

DEMO_ANNOTATIONS_V1 = [
    {
        "type": "High Risk",
        "dimension": "数据合规",
        "content_snippet": "使用网络爬虫获取的10万条新闻文本数据进行训练",
        "violation": "可能违反数据隐私合规，使用网络爬虫获取的数据未经授权，可能导致专利驳回及法律风险",
        "legal_reference": "《专利审查指南》AI专章：数据采集应符合法律、社会公德和公共利益要求",
        "matched_case": "CN2023XXXXXX（因数据来源不明被驳回）",
        "suggestion": "建议修改为：使用经脱敏处理且获得合法授权的开源数据集进行训练，并详述数据预处理的脱敏算法",
        "start_index": 204,
        "end_index": 226,
    },
    {
        "type": "Medium Risk",
        "dimension": "黑盒披露",
        "content_snippet": "采用PyTorch框架实现，在单张NVIDIA A100 GPU上完成训练",
        "violation": "模型结构描述不够充分，缺少关键超参数和训练过程说明",
        "legal_reference": "《专利审查指南》AI专章·说明书撰写要求：应充分公开模型结构和训练过程",
        "matched_case": None,
        "suggestion": "建议补充模型训练的超参数设置（如学习率、优化器、batch size等）和训练过程描述",
        "start_index": 260,
        "end_index": 290,
    },
    {
        "type": "Medium Risk",
        "dimension": "创造性/进步性",
        "content_snippet": "引入自适应温度参数和GELU激活函数",
        "violation": "技术效果缺乏实验数据支撑，未提供对比实验结果",
        "legal_reference": "《专利审查指南》AI专章·创造性判断规则：算法特征应对技术方案作出创造性贡献",
        "matched_case": None,
        "suggestion": "建议补充消融实验数据，量化各改进组件对分类精度的贡献",
        "start_index": 150,
        "end_index": 170,
    },
]

DEMO_ANNOTATIONS_V2 = [
    {
        "type": "Low Risk",
        "dimension": "黑盒披露",
        "content_snippet": "采用PyTorch 2.0框架实现",
        "violation": "已补充部分训练超参数，但模型整体架构图和层间连接关系仍不够清晰",
        "legal_reference": "《专利审查指南》AI专章·说明书撰写要求：应充分公开模型结构",
        "matched_case": None,
        "suggestion": "建议补充模型整体架构图和各层之间的连接关系描述",
        "start_index": 260,
        "end_index": 280,
    },
    {
        "type": "Suggestion",
        "dimension": "创造性/进步性",
        "content_snippet": "分类精度提升3.2%",
        "violation": "已有部分效果描述，建议进一步补充消融实验数据",
        "legal_reference": "《专利审查指南》AI专章·创造性判断规则",
        "matched_case": None,
        "suggestion": "建议补充消融实验，分别验证温度参数和GELU激活函数的独立贡献",
        "start_index": 350,
        "end_index": 365,
    },
]


async def seed_demo_data():
    engine = create_async_engine(settings.DATABASE_URL, echo=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        result = await session.execute(select(User).where(User.email == "admin@patent.com"))
        admin = result.scalar_one_or_none()

        if not admin:
            admin = User(
                email="admin@patent.com",
                name="admin",
                hashed_password=hash_password("admin"),
                role="ADMIN",
            )
            session.add(admin)
            await session.flush()
            logger.info("Created admin user")

        result = await session.execute(select(Project).where(Project.user_id == admin.id))
        existing_projects = result.scalars().all()

        if len(existing_projects) > 0:
            for p in existing_projects:
                await session.execute(Asset.__table__.delete().where(Asset.project_id == p.id))
                await session.execute(Draft.__table__.delete().where(Draft.project_id == p.id))
                await session.execute(ReviewLog.__table__.delete().where(ReviewLog.project_id == p.id))
            await session.execute(Project.__table__.delete().where(Project.user_id == admin.id))
            await session.flush()
            logger.info(f"Cleared {len(existing_projects)} existing projects")

        now = datetime.utcnow()

        project1 = Project(
            title="一种基于改进Transformer架构的文本分类方法",
            user_id=admin.id,
            status="REVIEWING",
            compliance_score=78,
            created_at=now - timedelta(days=5),
            updated_at=now - timedelta(hours=2),
        )
        session.add(project1)
        await session.flush()

        project2 = Project(
            title="一种基于多模态大模型的视频生成方法",
            user_id=admin.id,
            status="DRAFTING",
            compliance_score=52,
            created_at=now - timedelta(days=3),
            updated_at=now - timedelta(days=1),
        )
        session.add(project2)
        await session.flush()

        project3 = Project(
            title="一种基于图神经网络的分子性质预测方法",
            user_id=admin.id,
            status="COMPLETED",
            compliance_score=91,
            created_at=now - timedelta(days=7),
            updated_at=now - timedelta(hours=8),
        )
        session.add(project3)
        await session.flush()

        asset1 = Asset(
            project_id=project1.id,
            type="IMAGE",
            file_name="transformer_architecture.png",
            file_path=f"{project1.id}/transformer_architecture.png",
            extracted_data=DEMO_TOPOLOGY,
            created_at=now - timedelta(days=5),
        )
        asset2 = Asset(
            project_id=project1.id,
            type="CODE",
            file_name="attention_module.py",
            file_path=f"{project1.id}/attention_module.py",
            extracted_data=DEMO_CODE_ANALYSIS,
            created_at=now - timedelta(days=5),
        )
        asset3 = Asset(
            project_id=project2.id,
            type="IMAGE",
            file_name="video_gen_arch.png",
            file_path=f"{project2.id}/video_gen_arch.png",
            extracted_data={
                "layers": [
                    {"name": "Text Encoder", "params": {"model": "CLIP-ViT"}, "input": "text_prompt", "output": "Diffusion"},
                    {"name": "Latent Diffusion", "params": {"steps": 50, "guidance": 7.5}, "input": "Text Encoder", "output": "VAE Decoder"},
                    {"name": "VAE Decoder", "params": {"latent_dim": 4}, "input": "Latent Diffusion", "output": "Video Frames"},
                ],
                "data_flow": ["text_prompt -> Text Encoder -> Latent Diffusion -> VAE Decoder -> Video Frames"]
            },
            created_at=now - timedelta(days=3),
        )
        asset4 = Asset(
            project_id=project3.id,
            type="IMAGE",
            file_name="gnn_molecular.png",
            file_path=f"{project3.id}/gnn_molecular.png",
            extracted_data={
                "layers": [
                    {"name": "Node Embedding", "params": {"dim": 128}, "input": "atom_features", "output": "GAT Layer"},
                    {"name": "GAT Layer", "params": {"heads": 8, "dim": 128}, "input": "Node Embedding", "output": "Global Pooling"},
                    {"name": "Global Pooling", "params": {"method": "attention"}, "input": "GAT Layer", "output": "MLP Head"},
                    {"name": "MLP Head", "params": {"hidden": 256, "output": 1}, "input": "Global Pooling", "output": "prediction"},
                ],
                "data_flow": ["atom_features -> Node Embedding -> GAT Layer -> Global Pooling -> MLP Head -> prediction"]
            },
            created_at=now - timedelta(days=7),
        )
        asset5 = Asset(
            project_id=project3.id,
            type="CODE",
            file_name="gat_model.py",
            file_path=f"{project3.id}/gat_model.py",
            extracted_data=None,
            created_at=now - timedelta(days=7),
        )
        session.add_all([asset1, asset2, asset3, asset4, asset5])
        await session.flush()

        draft1_v1 = Draft(
            project_id=project1.id,
            content=DEMO_DRAFT_V1,
            version=1,
            compliance_score=52,
            annotations=[a for a in DEMO_ANNOTATIONS_V1],
            created_at=now - timedelta(days=4),
        )
        draft1_v2 = Draft(
            project_id=project1.id,
            content=DEMO_DRAFT_V2,
            version=2,
            compliance_score=68,
            annotations=[a for a in DEMO_ANNOTATIONS_V2],
            created_at=now - timedelta(days=2),
        )
        draft1_v3 = Draft(
            project_id=project1.id,
            content=DEMO_DRAFT_V3,
            version=3,
            compliance_score=78,
            annotations=None,
            created_at=now - timedelta(hours=2),
        )

        draft2_v1 = Draft(
            project_id=project2.id,
            content="# 专利交底书\n\n## 一、发明名称\n一种基于多模态大模型的视频生成方法\n\n## 二、背景技术\n（待完善）\n\n## 三、发明目的\n（待完善）\n\n## 四、技术方案\n（待完善）",
            version=1,
            compliance_score=52,
            annotations=None,
            created_at=now - timedelta(days=2),
        )

        draft3_v1 = Draft(
            project_id=project3.id,
            content="# 专利交底书\n\n## 一、发明名称\n一种基于图神经网络的分子性质预测方法\n\n## 二、背景技术\n传统的分子性质预测方法依赖于人工特征工程，效率低且泛化能力差。\n\n## 三、发明目的\n提出一种基于图注意力网络的分子性质预测方法。\n\n## 四、技术方案\n使用8头图注意力网络，128维节点嵌入，注意力全局池化。\n\n## 五、具体实施方式\n在MoleculeNet基准数据集上进行实验，ROC-AUC达到0.912。\n\n## 六、有益效果\n相比传统方法提升15%预测精度。",
            version=1,
            compliance_score=85,
            annotations=None,
            created_at=now - timedelta(days=6),
        )
        draft3_v2 = Draft(
            project_id=project3.id,
            content="# 专利交底书\n\n## 一、发明名称\n一种基于图神经网络的分子性质预测方法\n\n## 二、背景技术\n传统的分子性质预测方法依赖于人工特征工程（如分子指纹、描述符计算），效率低且泛化能力差。近年来，图神经网络在分子表示学习中展现了巨大潜力。\n\n## 三、发明目的\n提出一种基于图注意力网络的分子性质预测方法，通过注意力机制自动学习分子图中的关键子结构。\n\n## 四、技术方案\n使用8头图注意力网络（GAT），128维节点嵌入，注意力全局池化，256维MLP分类头。训练使用MoleculeNet开源数据集，经脱敏和合规审查。\n\n## 五、具体实施方式\n在MoleculeNet基准数据集上进行实验，ROC-AUC达到0.912。消融实验表明，去除注意力机制后AUC下降0.035。\n\n## 六、有益效果\n相比传统方法提升15%预测精度，模型结构清晰可解释，数据来源合规。",
            version=2,
            compliance_score=91,
            annotations=None,
            created_at=now - timedelta(hours=8),
        )
        session.add_all([draft1_v1, draft1_v2, draft1_v3, draft2_v1, draft3_v1, draft3_v2])
        await session.flush()

        review1_1 = ReviewLog(
            project_id=project1.id,
            draft_version=1,
            score_before=0,
            score_after=52,
            annotations=DEMO_ANNOTATIONS_V1,
            model_used="DeepSeek-V3.2",
            latency_ms=3200,
            created_at=now - timedelta(days=4),
        )
        review1_2 = ReviewLog(
            project_id=project1.id,
            draft_version=2,
            score_before=52,
            score_after=68,
            annotations=DEMO_ANNOTATIONS_V2,
            model_used="DeepSeek-V3.2",
            latency_ms=2800,
            created_at=now - timedelta(days=2),
        )
        review1_3 = ReviewLog(
            project_id=project1.id,
            draft_version=3,
            score_before=68,
            score_after=78,
            annotations=[{
                "type": "Suggestion",
                "dimension": "权利要求",
                "content_snippet": "整体模型参数量仅为1.2亿",
                "violation": "权利要求书尚未撰写，建议补充独立权利要求和从属权利要求",
                "legal_reference": "《专利法》第26条：权利要求书应当清楚、简明地限定要求专利保护的范围",
                "matched_case": None,
                "suggestion": "建议补充独立权利要求（覆盖整体方法）和从属权利要求（覆盖各改进组件）",
                "start_index": 400,
                "end_index": 415,
            }],
            model_used="DeepSeek-V3.2",
            latency_ms=2500,
            created_at=now - timedelta(hours=2),
        )
        review2_1 = ReviewLog(
            project_id=project2.id,
            draft_version=1,
            score_before=0,
            score_after=52,
            annotations=[{
                "type": "High Risk",
                "dimension": "黑盒披露",
                "content_snippet": "（待完善）",
                "violation": "技术方案、具体实施方式和有益效果均未填写，严重违反充分公开要求",
                "legal_reference": "《专利审查指南》AI专章·说明书撰写要求",
                "matched_case": None,
                "suggestion": "必须补充完整的技术方案描述、具体实施方式和有益效果",
                "start_index": 50,
                "end_index": 55,
            }],
            model_used="DeepSeek-V3.2",
            latency_ms=1800,
            created_at=now - timedelta(days=2),
        )
        review3_1 = ReviewLog(
            project_id=project3.id,
            draft_version=1,
            score_before=0,
            score_after=85,
            annotations=[{
                "type": "Medium Risk",
                "dimension": "创造性/进步性",
                "content_snippet": "相比传统方法提升15%预测精度",
                "violation": "效果描述缺乏消融实验数据支撑",
                "legal_reference": "《专利审查指南》AI专章·创造性判断规则",
                "matched_case": None,
                "suggestion": "建议补充消融实验数据，量化注意力机制的贡献",
                "start_index": 180,
                "end_index": 195,
            }],
            model_used="DeepSeek-V3.2",
            latency_ms=2100,
            created_at=now - timedelta(days=6),
        )
        review3_2 = ReviewLog(
            project_id=project3.id,
            draft_version=2,
            score_before=85,
            score_after=91,
            annotations=[{
                "type": "Suggestion",
                "dimension": "权利要求",
                "content_snippet": "模型结构清晰可解释",
                "violation": "建议补充权利要求书",
                "legal_reference": "《专利法》第26条",
                "matched_case": None,
                "suggestion": "建议撰写独立权利要求和从属权利要求",
                "start_index": 200,
                "end_index": 210,
            }],
            model_used="DeepSeek-V3.2",
            latency_ms=1900,
            created_at=now - timedelta(hours=8),
        )
        session.add_all([review1_1, review1_2, review1_3, review2_1, review3_1, review3_2])
        await session.flush()

        await session.commit()
        logger.info("Demo data seeded successfully!")
        logger.info(f"  - 3 projects created")
        logger.info(f"  - 5 assets created")
        logger.info(f"  - 6 drafts created")
        logger.info(f"  - 6 review logs created")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed_demo_data())
