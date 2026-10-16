// 작업 이름 → 프롬프트. 프롬프트를 고치면 version을 올린다. 응답 meta.promptVersion에 남는다. (기술 스펙 6.4)
import { combo } from './combo.js'
import { decode } from './decode.js'
import { grow, wild, bridge } from './map.js'

/**
 * @typedef {object} Prompt
 * @property {string} version
 * @property {import('zod').ZodType} schema  AI 출력 형식
 * @property {string} system
 * @property {(input: any) => string} user
 * @property {(output: any, input: any) => object} toResponse  AI 출력 → API 응답 (다시 검사 포함)
 */

/** @type {Record<string, Prompt>} */
export const PROMPTS = { combo, decode, grow, wild, bridge }
