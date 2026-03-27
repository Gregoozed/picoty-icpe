import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { authorize } from '../auth.js';
import { AppError } from '../error-handler.js';

function mockReq(user?: { userId: string; email: string; role: string }): Partial<Request> {
  return { user: user as any };
}

function mockRes(): Partial<Response> {
  return {};
}

describe('authorize', () => {
  it('calls next() when user role is in allowed roles', () => {
    const middleware = authorize('super_admin', 'icpe_admin');
    const req = mockReq({ userId: '1', email: 'a@b.com', role: 'super_admin' });
    const res = mockRes();
    const next = vi.fn();

    middleware(req as Request, res as Response, next as NextFunction);

    expect(next).toHaveBeenCalledOnce();
  });

  it('throws 403 when user role is not in allowed roles', () => {
    const middleware = authorize('super_admin');
    const req = mockReq({ userId: '1', email: 'a@b.com', role: 'station_manager' });
    const res = mockRes();
    const next = vi.fn();

    expect(() =>
      middleware(req as Request, res as Response, next as NextFunction),
    ).toThrowError(AppError);

    try {
      middleware(req as Request, res as Response, next as NextFunction);
    } catch (e) {
      expect((e as AppError).statusCode).toBe(403);
      expect((e as AppError).message).toBe('Accès refusé');
    }
  });

  it('throws 401 when req.user is undefined', () => {
    const middleware = authorize('super_admin');
    const req = mockReq(undefined);
    const res = mockRes();
    const next = vi.fn();

    expect(() =>
      middleware(req as Request, res as Response, next as NextFunction),
    ).toThrowError(AppError);

    try {
      middleware(req as Request, res as Response, next as NextFunction);
    } catch (e) {
      expect((e as AppError).statusCode).toBe(401);
      expect((e as AppError).message).toBe('Non authentifié');
    }
  });

  it('works with multiple allowed roles', () => {
    const middleware = authorize('station_manager', 'icpe_admin', 'super_admin');
    const req = mockReq({ userId: '2', email: 'b@c.com', role: 'icpe_admin' });
    const res = mockRes();
    const next = vi.fn();

    middleware(req as Request, res as Response, next as NextFunction);

    expect(next).toHaveBeenCalledOnce();
  });
});
