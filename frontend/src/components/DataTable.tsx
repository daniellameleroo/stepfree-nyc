// A "Show data table" toggle under every chart, so the numbers are available as text.
// <details> works with keyboards and screen readers out of the box.
interface Props {
  caption: string;
  columns: string[];
  rows: (string | number)[][];
}

export default function DataTable({ caption, columns, rows }: Props) {
  return (
    <details className="data-table">
      <summary>Show data table</summary>
      <div className="table-scroll small">
        <table>
          <caption className="visually-hidden">{caption}</caption>
          <thead>
            <tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}