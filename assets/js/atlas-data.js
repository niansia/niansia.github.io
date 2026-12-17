/* One primary field per published item. Keywords can cross fields but count
   only once within an item. Keep this editorial index keyed by the public
   slugs so translations and repeated links in the blog don't skew shares.
   No private manuscripts, monthly diaries or submission data are indexed. */
(() => {
  'use strict';

  const domains = {
    safety: ['AI safety', 'AI 安全', 'AI 安全', 'Safety'],
    multimodal: ['Multimodal reasoning', '多模態推理', '多模态推理', 'Multimodal'],
    vision: ['Computer vision', '電腦視覺', '计算机视觉', 'Vision'],
    agents: ['AI agents', 'AI 代理', 'AI 智能体', 'Agents'],
    engineering: ['Software engineering', '軟體工程', '软件工程', 'Engineering'],
    research: ['Research & education', '研究與教學', '研究与教学', 'Research']
  };

  // A shared vocabulary keeps synonymous source tags together across
  // languages. Product names and standard abbreviations stay untranslated.
  const terms = {
    agent: ['AI agents', 'AI 代理', 'AI 智能体'],
    audit: ['Audit trails', '稽核紀錄', '审计记录'],
    browser: ['Browser AI', '瀏覽器推論', '浏览器推理'],
    color: ['Color', '色彩', '色彩'],
    detection: ['AI image detection', '生成圖偵測', '生成图检测'],
    efficiency: ['Efficiency', '推論效率', '推理效率'],
    eval: ['Evaluation', '模型評估', '模型评估'],
    evidence: ['Evidence', '證據分析', '证据分析'],
    exam: ['Taiwan GSAT', '學測', '学测'],
    guards: ['Guardrails', '安全護欄', '安全护栏'],
    image: ['Image processing', '影像處理', '图像处理'],
    light: ['Low light', '低光增強', '低光增强'],
    open: ['Open source', '開源', '开源'],
    research: ['Research tools', '研究工具', '研究工具'],
    robust: ['Robustness', '穩健性', '鲁棒性'],
    skills: ['Agent Skills', 'Agent Skills', 'Agent Skills'],
    tests: ['Testing', '軟體測試', '软件测试'],
    tokens: ['Visual tokens', '視覺 Token', '视觉 Token'],
    tools: ['Tool calling', '工具呼叫', '工具调用'],
    video: ['Video', '影片理解', '视频理解']
  };

  // [primary field, keyword keys, optional project covered by an article]
  const projects = {
    zerostel: ['agents', 'agent Zerostel tools audit'],
    'adversarial-lab': ['safety', 'robust browser eval PGD'],
    lumigrid: ['vision', 'LumiGrid image light NTIRE'],
    'taiwan-exam': ['research', 'skills exam LLM'],
    kcrashlab: ['engineering', 'tests Windows evidence'],
    contextsec: ['safety', 'agent guards audit'],
    merriv: ['safety', 'eval evidence audit'],
    'ai-repo-gardener': ['agents', 'skills Python tests'],
    psg: ['agents', 'agent guards skills MCP'],
    noveltyaudit: ['research', 'skills research evidence'],
    'research-meeting-coach': ['research', 'skills research evidence'],
    chromarecover: ['vision', 'image color evidence']
  };
  const notes = {
    'lumigrid-notes': ['vision', 'LumiGrid light NTIRE eval', 'lumigrid'],
    'lumigrid-in-the-browser': ['vision', 'LumiGrid browser WebGPU PyTorch', 'lumigrid'],
    'taiwan-exam-design': ['research', 'skills exam LLM evidence', 'taiwan-exam']
  };
  const posts = {
    '2026-10-19-astrbot-gemini-enum': ['engineering', 'open AstrBot Gemini tools'],
    '2026-10-18-astrbot-background-tools': ['engineering', 'open AstrBot tools'],
    '2026-10-09-kornia-homography': ['vision', 'open kornia image'],
    '2026-10-08-zerostel-0-3': ['agents', 'open agent Zerostel guards tests', 'zerostel'],
    '2026-10-07-vllm-astrbot-prs': ['engineering', 'open AstrBot vLLM tools tests'],
    '2026-10-06-astrbot-background-log-export': ['engineering', 'open AstrBot'],
    '2026-10-05-zerostel': ['agents', 'open agent Zerostel audit', 'zerostel'],
    '2026-10-04-astrbot-dify-prs': ['engineering', 'open AstrBot Dify'],
    '2026-10-01-siglip2': ['multimodal', 'VLM detection robust SigLIP'],
    '2026-10-01-ntire2026-report': ['vision', 'NTIRE detection robust'],
    '2026-09-30-rine': ['vision', 'CLIP detection robust'],
    '2026-09-14-reroute': ['multimodal', 'VLM tokens video'],
    '2026-08-30-swarmworld': ['safety', 'agent LLM'],
    '2026-08-06-act2see': ['multimodal', 'VLM CoT video efficiency'],
    '2026-07-31-vtc-r1': ['multimodal', 'VLM CoT efficiency'],
    '2026-07-31-visionpulse': ['multimodal', 'VLM tokens CoT efficiency'],
    '2026-07-26-vskip': ['multimodal', 'VLM CoT efficiency']
  };

  function build(locale) {
    const lang = String(locale).toLowerCase();
    const key = lang === 'zh-tw' ? 'zh-TW' : lang === 'zh-cn' ? 'zh-CN' : 'en';
    const col = ['en','zh-TW','zh-CN'].indexOf(key);
    const segment = key.toLowerCase();
    const works = [], seen = new Set(), repos = new Map();
    function collect(source, index, kind) {
      const items = source?.[key];
      if (!Array.isArray(items)) return;
      for (const item of items) {
        if (!item || item.anonymous || item.draft) continue;
        const project = kind === 'project';
        const id = project ? item.id : item.slug;
        const title = project ? item.name : item.title;
        if (typeof id !== 'string' || !Object.hasOwn(index,id) || seen.has(id)) continue;
        if (typeof title !== 'string' || !title.trim()) continue;
        const [domain, words, related] = index[id];
        const tags = words.split(' ').map(word => terms[word]?.[col] || word);
        const work = {id, title, kind, domain, tags};
        if (project) {
          work.href = '/p/' + id + '/' + (key === 'en' ? '' : segment + '/');
          const repo = /^https:\/\/github\.com\/[\w.-]+\/([\w.-]+)\/?$/.exec(item.url)?.[1];
          if (repo) repos.set(id,repo);
        } else {
          if (kind === 'post') {
            // Paper readings are blog articles about others' research.
            if (item.type === 'paper') work.kind = 'reading';
            else if (item.type !== 'post') continue;
          }
          const base = kind === 'note' ? 'notes' : 'blog';
          if (item.url !== '/' + base + '/' + segment + '/' + id + '/') continue;
          work.href = item.url;
          if (/^\d{4}-\d{2}-\d{2}$/.test(item.date)) work.date = item.date;
        }
        const repo = repos.get(related || id);
        if (repo) work.repo = repo;
        seen.add(id);
        works.push(work);
      }
    }
    collect(window.NIANSIA_PROJECTS, projects, 'project');
    collect(window.NIANSIA_NOTES, notes, 'note');
    collect(window.NIANSIA_BLOG?.posts, posts, 'post');
    return {
      domains: Object.entries(domains).map(([id,names]) => ({
        id, label:names[col], short:names[col || 3]
      })),
      works
    };
  }
  window.NiansiaAtlasData = {build};
})();
