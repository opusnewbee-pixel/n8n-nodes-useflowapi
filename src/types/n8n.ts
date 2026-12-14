/**
 * Structural TypeScript interfaces compatible with n8n's `n8n-workflow` runtime
 * contract (`n8nNodesApiVersion: 1`). Keeps runtime dependencies at zero so
 * n8n's own bundled `n8n-workflow` is used without version conflicts.
 */

export type IDataObject = Record<string, unknown>;

export interface INodePropertyOptions {
  name: string;
  value: string | number | boolean;
  description?: string;
  action?: string;
}

export interface INodeProperties {
  displayName: string;
  name: string;
  type: 'string' | 'number' | 'boolean' | 'options' | 'json';
  typeOptions?: {
    password?: boolean;
    minValue?: number;
    maxValue?: number;
    rows?: number;
  };
  default: string | number | boolean;
  required?: boolean;
  noDataExpression?: boolean;
  placeholder?: string;
  description?: string;
  options?: INodePropertyOptions[];
  displayOptions?: {
    show?: Record<string, Array<string | number | boolean>>;
    hide?: Record<string, Array<string | number | boolean>>;
  };
}

export interface IAuthenticateGeneric {
  type: 'generic';
  properties: {
    headers?: Record<string, string>;
    qs?: Record<string, string>;
  };
}

export interface ICredentialTestRequest {
  request: {
    baseURL?: string;
    url: string;
    method?: 'GET' | 'POST';
  };
}

export interface ICredentialType {
  name: string;
  displayName: string;
  documentationUrl?: string;
  properties: INodeProperties[];
  authenticate?: IAuthenticateGeneric;
  test?: ICredentialTestRequest;
}

export interface INodeTypeDescription {
  displayName: string;
  name: string;
  icon?: string;
  group: string[];
  version: number;
  subtitle?: string;
  description: string;
  defaults: {
    name: string;
  };
  inputs: string[];
  outputs: string[];
  credentials?: Array<{
    name: string;
    required?: boolean;
  }>;
  properties: INodeProperties[];
}

export interface INodeExecutionData {
  json: IDataObject;
  pairedItem?: { item: number };
}

export interface IHttpRequestOptions {
  method: 'GET' | 'POST';
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
  qs?: Record<string, string | number>;
  json?: boolean;
}

export interface IExecuteFunctions {
  getInputData(): INodeExecutionData[];
  getNodeParameter(
    parameterName: string,
    itemIndex: number,
    fallbackValue?: unknown
  ): unknown;
  getCredentials(type: string): Promise<IDataObject>;
  continueOnFail(): boolean;
  helpers: {
    httpRequestWithAuthentication(
      credentialType: string,
      options: IHttpRequestOptions
    ): Promise<unknown>;
  };
}

export interface INodeType {
  description: INodeTypeDescription;
  execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]>;
}
