import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from '../types/n8n';

export class UseFlowApiApi implements ICredentialType {
  name = 'useFlowApiApi';
  displayName = 'UseFlowAPI API';
  documentationUrl = 'https://useflowapi.com/docs/authentication';

  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      placeholder: 'flow_sk_live_... or flow_sk_test_...',
      description:
        'Your UseFlowAPI Bearer key from https://useflowapi.com/console/apikeys ($0 test keys supported).',
    },
    {
      displayName: 'Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://useflowapi.com',
      required: true,
      description:
        'UseFlowAPI base URL (defaults to https://useflowapi.com; override only for local testing).',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiKey}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl}}',
      url: '/v1/balance',
      method: 'GET',
    },
  };
}
