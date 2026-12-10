import { describe, it, expect } from 'vitest';

describe('registration input validation', () => {
  it('validates role is one of the allowed values', () => {
    const validRoles = ['admin', 'teacher', 'student', 'parent'];
    const validateRole = (role: string) => validRoles.includes(role);
    expect(validateRole('teacher')).toBe(true);
    expect(validateRole('student')).toBe(true);
    expect(validateRole('parent')).toBe(true);
    expect(validateRole('admin')).toBe(true);
    expect(validateRole('hacker')).toBe(false);
    expect(validateRole('')).toBe(false);
  });

  it('validates student code format GIS-YYYY-NNNN', () => {
    const studentCodeRegex = /^GIS-\d{4}-\d{4}$/;
    expect(studentCodeRegex.test('GIS-2026-0101')).toBe(true);
    expect(studentCodeRegex.test('GIS-2026-0401')).toBe(true);
    expect(studentCodeRegex.test('GIS-2026-1')).toBe(false);
    expect(studentCodeRegex.test('INVALID')).toBe(false);
    expect(studentCodeRegex.test('gis-2026-0101')).toBe(false);
  });

  it('validates PIN is exactly 4 digits', () => {
    const pinRegex = /^\d{4}$/;
    expect(pinRegex.test('4821')).toBe(true);
    expect(pinRegex.test('0000')).toBe(true);
    expect(pinRegex.test('123')).toBe(false);
    expect(pinRegex.test('12345')).toBe(false);
    expect(pinRegex.test('abcd')).toBe(false);
  });

  it('validates email format', () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    expect(emailRegex.test('teacher@gaboroneintl.bw')).toBe(true);
    expect(emailRegex.test('parent@example.com')).toBe(true);
    expect(emailRegex.test('invalid')).toBe(false);
    expect(emailRegex.test('')).toBe(false);
  });

  it('validates full name is not empty', () => {
    const validateName = (name: string) => name.trim().length >= 2;
    expect(validateName('John Doe')).toBe(true);
    expect(validateName('J')).toBe(false);
    expect(validateName('')).toBe(false);
    expect(validateName('   ')).toBe(false);
  });
});
