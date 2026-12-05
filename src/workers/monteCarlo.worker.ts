import {
  runMonteCarloSimulation,
  SimulationInput,
  SimulationResult,
} from '../lib/pokerEngine';

export interface WorkerRequestMessage {
  requestId: number;
  input: SimulationInput;
}

export interface WorkerResponseMessage {
  requestId: number;
  result: SimulationResult;
}

self.onmessage = (event: MessageEvent<WorkerRequestMessage>) => {
  const { requestId, input } = event.data;
  const result = runMonteCarloSimulation({
    ...input,
    iterations: input.iterations ?? 25000,
  });
  const response: WorkerResponseMessage = { requestId, result };
  self.postMessage(response);
};
