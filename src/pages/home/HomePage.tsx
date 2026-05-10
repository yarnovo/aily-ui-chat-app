/**
 * HomePage · N agent 列表 (硬编码) · 用 @aily-ui/core ConversationItem 渲.
 *
 * 真硬编码 (5-9 阶段 · 真 agents 注册中心未起 · 真先列表):
 *   - xiaoxi (阿空小喜 · 红娘)
 *   - interviewer (阿空小问 · 访谈员)
 *
 * 点击 → /chat/:slug.
 */
import { useNavigate } from 'react-router-dom'
import { ConversationItem } from '@aily-ui/core'
import { useAuth } from '../../auth/AuthContext'
import { logout as apiLogout } from '../../api/auth'

const BACK_TO_INDEX = 'https://yarnovo.github.io/aily-ui-core/'

interface AgentEntry {
  slug: string
  name: string
  tagline: string
  lastMessage: string
}

const AGENTS: AgentEntry[] = [
  {
    slug: 'xiaoxi',
    name: '阿空小喜',
    tagline: '红娘 · 真挖真痛点',
    lastMessage: '你想找对象吗？跟我聊聊你 · 我帮你看看。',
  },
  {
    slug: 'interviewer',
    name: '阿空小问',
    tagline: '访谈员 · 真 30 分钟真说',
    lastMessage: '你好 · 我想了解一下你最近的烦恼。',
  },
]

export function HomePage() {
  const { user, setUnauthed } = useAuth()
  const navigate = useNavigate()

  const onLogout = async () => {
    await apiLogout().catch(() => undefined)
    setUnauthed()
    navigate('/login', { replace: true })
  }

  return (
    <div className="ak-app-stage">
      <a href={BACK_TO_INDEX} className="ak-back-to-index">
        回 aily-ui 总站
      </a>
      <div className="ak-home-page" data-testid="home-page">
        <header className="ak-home-header">
          <h1 className="ak-home-title" data-testid="home-title">
            阿空
          </h1>
          <p className="ak-home-subtitle">选一个 agent 开聊</p>
        </header>

        <div className="ak-home-list" data-testid="agent-list">
          {AGENTS.map((a) => (
            <div key={a.slug} data-testid={`agent-${a.slug}`}>
              <ConversationItem
                name={a.name}
                lastMessage={a.lastMessage}
                onPress={() => navigate(`/chat/${a.slug}`)}
                ariaLabel={`${a.name} · ${a.tagline}`}
              />
            </div>
          ))}
        </div>

        <div className="ak-home-user">
          <span data-testid="user-display">
            {user ? `已登录 · ${user.display_name}` : '未登录'}
          </span>
          <button
            type="button"
            className="ak-home-user__btn"
            onClick={onLogout}
            data-testid="logout-btn"
          >
            退出
          </button>
        </div>
      </div>
    </div>
  )
}

export default HomePage
