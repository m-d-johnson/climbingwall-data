import reportWebVitals from './reportWebVitals';
import * as webVitals from 'web-vitals';

jest.mock('web-vitals', () => ({
  getCLS: jest.fn(),
  getFID: jest.fn(),
  getFCP: jest.fn(),
  getLCP: jest.fn(),
  getTTFB: jest.fn(),
}));

const metrics = ['getCLS', 'getFID', 'getFCP', 'getLCP', 'getTTFB'];

// Let the dynamic import('web-vitals') resolve.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  jest.clearAllMocks();
});

test('passes the callback to every web-vitals metric', async () => {
  // A plain function: jest.fn() comes from another realm, so it fails `instanceof Function`.
  const onPerfEntry = () => {};

  reportWebVitals(onPerfEntry);
  await flush();

  metrics.forEach((name) => expect(webVitals[name]).toHaveBeenCalledWith(onPerfEntry));
});

test.each([[undefined], ['not a function'], [{}]])(
  'does nothing without a callback function (%p)',
  async (arg) => {
    reportWebVitals(arg);
    await flush();

    metrics.forEach((name) => expect(webVitals[name]).not.toHaveBeenCalled());
  }
);
