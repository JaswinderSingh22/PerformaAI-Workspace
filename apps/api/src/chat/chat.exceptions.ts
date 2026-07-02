import {
  BadGatewayException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';

const LLM_ERROR_CODES = new Set([
  'INVALID_REQUEST',
  'AUTHENTICATION',
  'RATE_LIMIT',
  'PROVIDER_ERROR',
  'EMPTY_RESPONSE',
  'UNKNOWN',
]);

type LLMErrorLike = Error & { code: string };

function isLLMError(error: unknown): error is LLMErrorLike {
  return (
    error instanceof Error &&
    'code' in error &&
    typeof error.code === 'string' &&
    LLM_ERROR_CODES.has(error.code)
  );
}

export function mapLLMErrorToHttp(error: unknown): HttpException {
  if (isLLMError(error)) {
    const message = error.message;

    switch (error.code) {
      case 'INVALID_REQUEST':
        return new BadGatewayException(message);
      case 'AUTHENTICATION':
        return new UnauthorizedException('LLM provider authentication failed');
      case 'RATE_LIMIT':
        return new HttpException(message, HttpStatus.TOO_MANY_REQUESTS);
      case 'PROVIDER_ERROR':
      case 'EMPTY_RESPONSE':
        return new ServiceUnavailableException(message);
      default:
        return new InternalServerErrorException(message);
    }
  }

  if (error instanceof Error) {
    return new InternalServerErrorException(error.message);
  }

  return new InternalServerErrorException('Unexpected error');
}
