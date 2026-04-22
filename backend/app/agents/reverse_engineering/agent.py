import json
import logging
from typing import AsyncIterator

from app.agents.reverse_engineering.vision_parser import parse_architecture_image
from app.agents.reverse_engineering.code_analyzer import analyze_code
from app.agents.reverse_engineering.draft_generator import (
    infer_tech_effects,
    generate_draft_stream,
    generate_draft,
)

logger = logging.getLogger(__name__)


async def run_vision_parse(image_bytes: bytes) -> dict:
    return await parse_architecture_image(image_bytes)


async def run_code_analyze(code_content: str, language: str = "python") -> dict:
    return await analyze_code(code_content, language)


async def run_tech_effect_infer(topology_data: dict, code_analysis: dict) -> list[str]:
    return await infer_tech_effects(topology_data, code_analysis)


async def run_draft_generate_stream(
    topology_data: dict,
    code_analysis: dict,
    tech_effects: list[str],
) -> AsyncIterator[str]:
    async for chunk in generate_draft_stream(topology_data, code_analysis, tech_effects):
        yield chunk


async def run_draft_generate(
    topology_data: dict,
    code_analysis: dict,
    tech_effects: list[str],
) -> str:
    return await generate_draft(topology_data, code_analysis, tech_effects)
