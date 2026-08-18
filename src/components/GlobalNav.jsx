export default function GlobalNav() {
  return (
    <header className="global-nav">
      <div className="global-nav-inner">
        <a className="brand" href="#home">
          응급실
        </a>
        <nav className="nav-links" aria-label="주요 메뉴">
          <a href="#home">홈</a>
          <a href="#gallery">갤러리</a>
          <a href="#calendar">일정</a>
        </nav>
        <a className="btn-primary nav-cta" href="#gallery">
          사진 올리기
        </a>
      </div>
    </header>
  )
}
