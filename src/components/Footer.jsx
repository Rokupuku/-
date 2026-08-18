export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <h5 className="caption-strong">응급실</h5>
          <p className="caption">사진과 일정을 한곳에서 확인하고 맞춰 가는 공간입니다.</p>
        </div>
        <div>
          <h5 className="caption-strong">둘러보기</h5>
          <a href="#home">홈</a>
          <a href="#gallery">갤러리</a>
          <a href="#calendar">일정</a>
        </div>
        <div>
          <h5 className="caption-strong">안내</h5>
          <a href="#gallery">사진 올리기</a>
          <a href="#calendar">일정 조정하기</a>
        </div>
      </div>
      <p className="footer-legal fine-print">사진과 일정은 이 브라우저에 저장됩니다.</p>
    </footer>
  )
}
