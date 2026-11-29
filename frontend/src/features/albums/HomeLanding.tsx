import { Link } from 'react-router'
import '../../styles/home-landing.css'

function EntryArrow() {
  return <span className="landing-entry-arrow" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none"><path d="M4.75 12h14.5m-5.5-5.5 5.5 5.5-5.5 5.5" /></svg>
  </span>
}

export function HomeLanding({ username }: { username: string }) {
  return <main className="home-landing">
    <div className="landing-intro">
      <h1>你好，{username}</h1>
    </div>
    <nav className="landing-entries" aria-label="首页入口">
      <Link className="landing-entry landing-map" to="/map" aria-labelledby="landing-map-title" aria-describedby="landing-map-description">
        <img className="landing-map-preview" src="/home/footprint-cover.webp" width="800" height="544" alt="" decoding="async" />
        <div className="landing-map-copy">
          <h2 id="landing-map-title">城市地图</h2>
          <p id="landing-map-description">点开有照片的城市，翻看当年的影集。</p>
        </div>
        <EntryArrow />
      </Link>
      <Link className="landing-entry landing-albums" to="/albums" aria-labelledby="landing-albums-title" aria-describedby="landing-albums-description">
        <img className="landing-album-preview" src="/home/lake-cover.webp" width="1000" height="667" alt="" decoding="async" />
        <div className="landing-album-copy">
          <div>
            <h2 id="landing-albums-title">我的相册</h2>
            <p id="landing-albums-description">按城市与年份浏览。</p>
          </div>
          <EntryArrow />
        </div>
      </Link>
      <Link className="landing-entry landing-add" to="/add" aria-labelledby="landing-add-title" aria-describedby="landing-add-description">
        <span className="landing-add-icon" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none"><path d="M16 8v16M8 16h16" /></svg>
        </span>
        <div>
          <h2 id="landing-add-title">添加照片</h2>
          <p id="landing-add-description">选城市，保存新照片。</p>
        </div>
        <EntryArrow />
      </Link>
    </nav>
  </main>
}
