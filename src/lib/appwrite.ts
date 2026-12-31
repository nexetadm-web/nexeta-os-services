import { Client, Account, Functions, ID, Query } from 'appwrite';

const endpoint = import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://fra.cloud.appwrite.io/v1';
const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID || '6ac074ae000839e08f77';

export const client = new Client();

if (endpoint && projectId) {
  client
    .setEndpoint(endpoint)
    .setProject(projectId);
}

export const account = new Account(client);
export const functions = new Functions(client);

// Appwrite Function Gateway Identifier
export const APPWRITE_FUNCTION_ID = import.meta.env.VITE_APPWRITE_FUNCTION_ID || '6ac46c5d0016df6d4223';

export { ID, Query };
export default client;
