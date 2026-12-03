import { render, screen } from '@testing-library/react';
import App from './App';

// d3 v7 is ESM-only, which CRA's Jest cannot parse; the table render is not exercised here.
jest.mock('d3', () => ({}));

beforeEach(() => {
  global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve([]) }));
});

test('renders the page heading', () => {
  render(<App />);
  expect(screen.getByText(/climbing walls data/i)).toBeInTheDocument();
});
