import axios from 'axios';
import type { AiHealthResponse, RagSearchResult } from '../types/api';

const aiApi = axios.create({
  baseURL: '/ai',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

export const getAiHealth = () =>
  aiApi.get<AiHealthResponse>('/health').then(r => r.data);

export const searchRagMemory = (query: string) =>
  aiApi.get<RagSearchResult>('/memory/search', { params: { query } }).then(r => r.data);
