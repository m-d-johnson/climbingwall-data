import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

const WALLS_URL =
  'https://raw.githubusercontent.com/m-d-johnson/climbingwall-data/main/walls.json';

const respondWith = (data) => {
  global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve(data) }));
};

afterEach(() => {
  jest.restoreAllMocks();
});

test('renders the page heading', async () => {
  respondWith([{ name: 'Only Wall' }]);
  render(<App />);
  expect(screen.getByRole('heading', { name: /climbing walls data/i })).toBeInTheDocument();
  // Let the fetch settle so the state update happens inside the test.
  expect(await screen.findByRole('cell', { name: 'Only Wall' })).toBeInTheDocument();
});

test('fetches walls.json from main and renders a row per wall', async () => {
  respondWith([
    { name: 'First Wall', address: { postcode: 'AA1 1AA' } },
    { name: 'Second Wall', address: { postcode: 'BB2 2BB' } },
  ]);

  render(<App />);

  expect(await screen.findByRole('cell', { name: 'First Wall' })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(WALLS_URL);
  expect(screen.getByRole('cell', { name: 'Second Wall' })).toBeInTheDocument();
  // The postcode has its own column as well as ending the full address.
  expect(screen.getAllByRole('cell', { name: 'BB2 2BB' })).toHaveLength(2);
});

test('logs the error and shows no rows when the fetch fails', async () => {
  const error = new Error('offline');
  global.fetch = jest.fn(() => Promise.reject(error));
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

  render(<App />);

  await waitFor(() =>
    expect(consoleError).toHaveBeenCalledWith('Error fetching the data:', error)
  );
  expect(screen.getAllByRole('columnheader').length).toBeGreaterThan(0);
  expect(screen.queryAllByRole('cell')).toHaveLength(0);
});
