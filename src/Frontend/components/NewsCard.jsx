// NewsCard — Tech headlines carousel with navigation and refresh
import React from "react";
import Icon from "./Icon";

function NewsCard({ articles, newsIndex, newsLoading, onPrev, onNext, onSetIndex, onRefresh }) {
  const article = articles[newsIndex];
  const count = Math.max(articles.length, 1);

  return (
    <section className="card news-card fade-in" aria-label="Tech headlines">
      <div className="news-head">
        <div className="block-title">
          <span className="icon-tile green" style={{ width: 30, height: 30, borderRadius: 9 }}>
            <Icon name="newspaper" size={15} />
          </span>
          Tech headlines
        </div>
        <div className="news-nav">
          {articles.length > 1 && (
            <>
              <span className="news-index">
                {newsIndex + 1} / {count}
              </span>
              <button type="button" className="btn-icon btn-icon-sm" onClick={onPrev} aria-label="Previous headline" title="Previous headline">
                <Icon name="chevronLeft" size={15} />
              </button>
              <button type="button" className="btn-icon btn-icon-sm" onClick={onNext} aria-label="Next headline" title="Next headline">
                <Icon name="chevronRight" size={15} />
              </button>
            </>
          )}
          <button
            type="button"
            className="btn-icon btn-icon-sm"
            onClick={onRefresh}
            disabled={newsLoading}
            aria-label="Refresh headlines"
            title="Refresh headlines"
          >
            <Icon name="refresh" size={14} className={newsLoading ? "spin-anim" : ""} />
          </button>
        </div>
      </div>

      {article ? (
        <div key={newsIndex} className="fade-in">
          <p className="news-headline">{article.title}</p>
          <div className="news-meta">
            <span className="source-tag">{article.source}</span>
            {article.time && (
              <span className="news-time" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Icon name="clock" size={12} />
                {article.time}
              </span>
            )}
            {article.url && (
              <a href={article.url} target="_blank" rel="noopener noreferrer" className="news-link">
                Read article
                <Icon name="arrowUpRight" size={13} />
              </a>
            )}
          </div>

          {articles.length > 1 && (
            <div className="news-dots">
              {articles.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onSetIndex(i)}
                  aria-label={`Show headline ${i + 1}`}
                  aria-current={i === newsIndex ? "true" : undefined}
                  className={`news-dot${i === newsIndex ? " active" : ""}`}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="news-empty">No headlines right now. Refresh in a moment to see today&apos;s tech news.</p>
      )}
    </section>
  );
}

export default NewsCard;
