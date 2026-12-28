import { MATRIX_COLUMNS, MATRIX_ROWS } from '@/lib/compare/competitors';

export function CompareMatrix({
  caption = 'Budget Brain compared with other budgeting apps',
}: {
  caption?: string;
}) {
  return (
    <div>
      <p className='text-xs text-[var(--landing-dim)] lg:hidden'>
        Swipe sideways to see every app.
      </p>
      <div className='landing-compare landing-compare-wide mt-2 overflow-x-auto lg:overflow-x-visible md:mt-4'>
        <table>
          <caption className='sr-only'>{caption}</caption>
          <thead>
            <tr>
              <th scope='col'>Topic</th>
              {MATRIX_COLUMNS.map((column) => (
                <th key={column.key} scope='col'>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MATRIX_ROWS.map((row) => (
              <tr key={row.topic}>
                <th scope='row'>{row.topic}</th>
                {MATRIX_COLUMNS.map((column) => (
                  <td
                    key={column.key}
                    className={
                      column.key === 'budgetBrain'
                        ? 'landing-compare-us'
                        : undefined
                    }
                  >
                    {row.values[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
