import { useMemo, useState } from 'react'
import { usePersistentState } from '../hooks/usePersistentState.js'
import { isRestDay } from '../lib/holidays.js'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
const STATUSES = ['제안', '조정중', '확정']

function toDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function buildCells(cursor) {
  const first = startOfMonth(cursor)
  const start = new Date(first)
  start.setDate(first.getDate() - first.getDay())
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return date
  })
}

const emptyDraft = {
  id: '',
  title: '',
  date: '',
  startTime: '09:00',
  endTime: '10:00',
  author: '',
  attendees: '',
  note: '',
  status: '제안',
}

export default function Calendar() {
  const [events, setEvents] = usePersistentState('calendar-events', [])
  const [cursor, setCursor] = useState(() => new Date())
  const [selected, setSelected] = useState(() => toDateKey(new Date()))
  const [draft, setDraft] = useState(null)

  const cells = useMemo(() => buildCells(cursor), [cursor])
  const todayKey = toDateKey(new Date())
  const selectedEvents = events
    .filter((event) => event.date === selected)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
  const upcoming = [...events]
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
    .slice(0, 6)

  function openNew(dateKey = selected) {
    setDraft({ ...emptyDraft, id: crypto.randomUUID(), date: dateKey })
  }

  function saveDraft(event) {
    event.preventDefault()
    if (!draft.title.trim()) return
    setEvents((current) => {
      const exists = current.some((item) => item.id === draft.id)
      if (exists) {
        return current.map((item) => (item.id === draft.id ? draft : item))
      }
      return [...current, draft]
    })
    setSelected(draft.date)
    setDraft(null)
  }

  function removeEvent(id) {
    setEvents((current) => current.filter((item) => item.id !== id))
    setDraft(null)
  }

  function shiftMonth(step) {
    setCursor((current) => new Date(current.getFullYear(), current.getMonth() + step, 1))
  }

  return (
    <section className="section dark" id="calendar">
      <div className="section-inner">
        <div className="section-head split dark-head">
          <div>
            <p className="eyebrow">Schedule</p>
            <h2 className="display-lg">일정 캘린더</h2>
            <p>날짜를 고르고, 일정을 올리고, 서로 시간을 맞춰 보세요.</p>
          </div>
        </div>

        <div className="calendar-layout">
          <div className="calendar-card">
            <div className="cal-toolbar">
              <button type="button" className="btn-icon" onClick={() => shiftMonth(-1)} aria-label="이전 달">
                ‹
              </button>
              <h3 className="tagline">
                {cursor.getFullYear()}년 {cursor.getMonth() + 1}월
              </h3>
              <button type="button" className="btn-icon" onClick={() => shiftMonth(1)} aria-label="다음 달">
                ›
              </button>
            </div>

            <div className="cal-weekdays">
              {WEEKDAYS.map((day, index) => (
                <span className={`caption-strong ${index === 0 || index === 6 ? 'rest' : ''}`} key={day}>
                  {day}
                </span>
              ))}
            </div>

            <div className="cal-grid">
              {cells.map((date) => {
                const key = toDateKey(date)
                const inMonth = date.getMonth() === cursor.getMonth()
                const rest = isRestDay(date)
                const dayEvents = events.filter((item) => item.date === key).slice(0, 2)
                return (
                  <button
                    type="button"
                    key={key}
                    className={[
                      'cal-day',
                      inMonth ? '' : 'muted',
                      rest ? 'rest' : '',
                      key === todayKey ? 'today' : '',
                      key === selected ? 'selected' : '',
                    ].join(' ')}
                    onClick={() => setSelected(key)}
                    onDoubleClick={() => openNew(key)}
                  >
                    <span className="day-num">{date.getDate()}</span>
                    <div className="event-dots">
                      {dayEvents.map((item) => (
                        <span className={`event-chip status-${item.status}`} key={item.id}>
                          {item.title}
                        </span>
                      ))}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <aside className="agenda-card">
            <div className="cal-toolbar">
              <div>
                <p className="caption">선택한 날</p>
                <h3 className="tagline">{selected.replaceAll('-', '.')}</h3>
              </div>
              <button type="button" className="btn-primary" onClick={() => openNew(selected)}>
                일정 추가
              </button>
            </div>

            <div className="agenda-list">
              {selectedEvents.length === 0 && (
                <p className="caption">이 날에는 아직 일정이 없습니다.</p>
              )}
              {selectedEvents.map((item) => (
                <button type="button" className="agenda-item" key={item.id} onClick={() => setDraft(item)}>
                  <h4 className="body-strong">{item.title}</h4>
                  <p className="caption">
                    {item.startTime}–{item.endTime} · {item.status}
                    {item.author ? ` · ${item.author}` : ''}
                  </p>
                  {item.attendees && <p className="caption">함께: {item.attendees}</p>}
                </button>
              ))}
            </div>

            <h4 className="caption-strong" style={{ marginTop: 28 }}>다가오는 일정</h4>
            <div className="agenda-list">
              {upcoming.length === 0 && <p className="caption">등록된 일정이 없습니다.</p>}
              {upcoming.map((item) => (
                <button type="button" className="agenda-item" key={`up-${item.id}`} onClick={() => {
                  setSelected(item.date)
                  setDraft(item)
                }}>
                  <h4 className="body-strong">{item.title}</h4>
                  <p className="caption">
                    {item.date} {item.startTime} · {item.status}
                  </p>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>

      {draft && (
        <div className="modal-backdrop" onClick={() => setDraft(null)}>
          <form className="modal" onClick={(event) => event.stopPropagation()} onSubmit={saveDraft}>
            <h3 className="display-md" style={{ fontSize: 28 }}>일정 {events.some((item) => item.id === draft.id) ? '조정' : '추가'}</h3>
            <p className="caption">제목, 시간, 참석자를 넣고 상태를 바꿔 서로 맞춰 보세요.</p>

            <div className="field">
              <label htmlFor="title">제목</label>
              <input
                id="title"
                className="input-pill"
                value={draft.title}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                placeholder="예: 당직 인수인계"
                required
              />
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="date">날짜</label>
                <input
                  id="date"
                  className="input-pill"
                  type="date"
                  value={draft.date}
                  onChange={(event) => setDraft({ ...draft, date: event.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="author">작성자</label>
                <input
                  id="author"
                  className="input-pill"
                  value={draft.author}
                  onChange={(event) => setDraft({ ...draft, author: event.target.value })}
                  placeholder="이름"
                />
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="startTime">시작</label>
                <input
                  id="startTime"
                  className="input-pill"
                  type="time"
                  value={draft.startTime}
                  onChange={(event) => setDraft({ ...draft, startTime: event.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="endTime">종료</label>
                <input
                  id="endTime"
                  className="input-pill"
                  type="time"
                  value={draft.endTime}
                  onChange={(event) => setDraft({ ...draft, endTime: event.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="attendees">참석자</label>
              <input
                id="attendees"
                className="input-pill"
                value={draft.attendees}
                onChange={(event) => setDraft({ ...draft, attendees: event.target.value })}
                placeholder="예: 민수, 지현"
              />
            </div>

            <div className="field">
              <label>상태</label>
              <div className="status-row">
                {STATUSES.map((status) => (
                  <button
                    type="button"
                    key={status}
                    className={`chip ${draft.status === status ? 'selected' : ''}`}
                    onClick={() => setDraft({ ...draft, status })}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="note">메모</label>
              <textarea
                id="note"
                className="input-area"
                value={draft.note}
                onChange={(event) => setDraft({ ...draft, note: event.target.value })}
                placeholder="조정할 내용이나 확인 사항을 남겨 주세요."
              />
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-danger-text" onClick={() => removeEvent(draft.id)}>
                삭제
              </button>
              <div className="right">
                <button type="button" className="btn-pearl" onClick={() => setDraft(null)}>
                  닫기
                </button>
                <button type="submit" className="btn-primary">
                  저장
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
