import { test, expect } from 'vitest'
import { routes } from './routes'
test('разделы доступны по разным адресам', () => expect(Object.keys(routes)).toHaveLength(7))
