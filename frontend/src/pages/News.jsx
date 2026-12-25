import { useState } from "react";
import { Newspaper } from "lucide-react";
import { api, useLive } from "../lib/api";
import { timeAgo } from "../lib/format";
import { makeFlaps } from "../heroes/flaps";
import { PageHero } from "../heroes/PageHero";
import { Button, Chips, Empty, Failed, Loading, Plate } from "../ui";

export default function News() {
  const news = useLive("news", ({ signal }) => api("/live/news", { signal }).then((response) => response.data));
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(24);
  const [board, setBoard] = useState(0);
  const articles = (news.data?.articles || []).filter((story) => !topic || story.topic === topic);
  const top = (news.data?.articles || []).slice(0, 8);
  const showing = top[board % (top.length || 1)];
  const topics = [...new Set((news.data?.articles || []).map((story) => story.topic))];
  const working = (news.data?.sources || []).filter((source) => source.ok).map((source) => source.name);
  return (
    <>
      <PageHero lines={["News"]} lead="Headlines from motorcycle publishers as they come out. Each one opens on the publisher’s own site." size="low" make={makeFlaps} data={showing?.title || (news.loading ? "Collecting headlines" : "No headlines right now")}>
        {showing && (
          <>
            <div className="row"><Button kind="main" href={showing.url}>Read this story</Button><Button onClick={() => setBoard(board + 1)}>Next headline</Button></div>
            <p className="page-hero-note" role="status"><span className="hidden-text">{showing.title}. </span>{showing.source}, {timeAgo(showing.publishedAt)}</p>
          </>
        )}
      </PageHero>
      <div className="wrap page-end stack">
        {news.loading && <Loading>Collecting headlines</Loading>}
        {news.error && <Failed error={news.error} retry={news.retry} />}
        {news.data && (
          <>
            <Chips label="Topic" value={topic} onChange={(value) => { setTopic(value); setCount(24); }} options={[["", "Everything"], ...topics.map((name) => [name, name])]} />
            {!articles.length && <Empty title="No stories right now" action={<Button onClick={news.retry}>Check again</Button>}>The publishers’ feeds are quiet or not answering.</Empty>}
            <h2 className="hidden-text">Stories</h2>
            <ul className="stories cascade">
              {articles.slice(0, count).map((story, index) => (
                <li key={story.id}>
                  <a href={story.url} target="_blank" rel="noreferrer">
                    <Plate src={story.image} width={640} eager={index === 0} icon={Newspaper} note="" referrerPolicy="no-referrer" />
                    <div><h3>{story.title}</h3><p className="muted">{story.summary}</p><span className="small muted">{story.source}, {timeAgo(story.publishedAt)}</span></div>
                  </a>
                </li>
              ))}
            </ul>
            {articles.length > count && <div className="more"><Button onClick={() => setCount(count + 24)}>Show more</Button></div>}
            {working.length > 0 && <p className="small muted">Sources: {new Intl.ListFormat("en-IN").format(working)}.</p>}
          </>
        )}
      </div>
    </>
  );
}
