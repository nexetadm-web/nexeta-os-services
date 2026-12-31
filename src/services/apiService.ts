import { functions, APPWRITE_FUNCTION_ID } from '../lib/appwrite';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/**
 * Execute a secure request to the nexeta-api Appwrite Function Gateway
 */
export async function executeApi<T = any>(
  action: string,
  payload: Record<string, any> = {}
): Promise<T> {
  try {
    const executionPromise = functions.createExecution({
      functionId: APPWRITE_FUNCTION_ID,
      body: JSON.stringify({ action, payload }),
      async: false,
    });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Function Gateway timeout (${action}). Check Appwrite Cloud status.`)), 12000)
    );

    const execution = await Promise.race([executionPromise, timeoutPromise]);

    let parsedResponse: ApiResponse<T>;
    try {
      parsedResponse = JSON.parse(execution.responseBody);
    } catch {
      throw new Error(`Failed to parse response from Appwrite Function Gateway (${APPWRITE_FUNCTION_ID}).`);
    }

    if (!parsedResponse.success) {
      throw new Error(parsedResponse.error || `Action '${action}' failed.`);
    }

    return parsedResponse.data as T;
  } catch (err: any) {
    console.error(`API Execution Error [${action}]:`, err);
    throw err;
  }
}
