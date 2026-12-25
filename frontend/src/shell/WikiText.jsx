import { useWiki } from "../lib/wiki";

export function WikiText({ title }) {
  const { data, error, loading } = useWiki(title);
  if (error) return <p className="muted">Wikipedia is not answering right now.</p>;
  if (loading) return <p className="muted" role="status">Fetching the story from Wikipedia</p>;
  return <div className="stack"><p>{data?.text}</p><p className="small muted">From <a href={data?.url} target="_blank" rel="noreferrer">Wikipedia</a>, under CC BY-SA</p></div>;
}
