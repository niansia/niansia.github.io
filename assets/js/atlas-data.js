/* Project, post and paper registries are the source of truth. A publication
   gets one field, and can contribute to many keyword counts, once each. */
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

  const locales = ['en','zh-TW','zh-CN'];
  const text = value => typeof value==='string' ? value.trim().replace(/\s+/g,' ') : '';
  const normalize = value => text(value).normalize('NFKC').toLowerCase();
  const list = value => Array.isArray(value) ? value : [];
  const isPublic = item => item && !item.draft && !item.anonymous && !item.private &&
    !item.unlisted && !item.hidden && !item.unpublished && item.published!==false && item.public!==false &&
    (!item.visibility || item.visibility==='public') &&
    !['draft','private','unlisted','hidden','unpublished','anonymous','under-review','in-prep'].includes(normalize(item.status));
  const validId = id => typeof id==='string' && /^[\p{L}\p{N}][\p{L}\p{N}_.-]*$/u.test(id);
  const repoName = url => /^https:\/\/github\.com\/[\w.-]+\/([\w.-]+)\/?$/i.exec(text(url))?.[1];
  const explicit = item => [item.tags,item.topics,item.keywords].flatMap(value =>
    Array.isArray(value) ? value : text(value).split(/[,，;]/)).map(text).filter(Boolean);

  // Classify by subject, not the URL. A field can vote only once per source
  // so an abstract that repeats a term cannot swamp the author's metadata.
  const subjects = {
    safety: /AI (?:safety|security)|cybersecurity|adversarial|model release|jailbreak|prompt injection|安全|對抗|对抗|越獄|越狱|攻擊|攻击/i,
    multimodal: /multi[- ]?modal|vision[- ]language|\b(?:m?llava|m?vlms?|mllms?)\b|visual tokens?|chain of thought|多模態|多模态|視覺語言|视觉语言|思考鏈|思维链/i,
    vision: /computer[- ]vision|(?:generated )?image (?:processing|generation|detection|enhancement|segmentation|restoration|classification)|object detection|low[- ]light|homography|\b(?:opencv|ntire|yolo\w*)\b|電腦視覺|计算机视觉|低光|影像|圖像|图像|生成圖|生成图|物件偵測|目标检测/i,
    agents: /\bagents?\b(?! skills?)|\bagentic\b|\bmcp\b|tool calling|AI 代理|智能[體体]|多代理|工具呼叫|工具调用/i,
    engineering: /software|systems reliability|open[- ]source|unit tests?|devops|web development|front[- ]?end|back[- ]?end|database|compiler|\b(?:kernel|linux|windows|api|cli|rust|debugging)\b|軟體|软件|開源|开源|系統開發|系统开发|資料庫|数据库|前端|後端|后端/i,
    research: /education|teaching|scholarly|research (?:workflow|tools?|meeting|methods?)|literature review|\b(?:gsat|exams?|academic)\b|學術|学术|學測|学测|考試|考试|研究工具|教學|教学|教育/i
  };
  function classify(kind, category, tags, title, summary, related) {
    const sources=[[category,16],[tags.join(' '),8],[title,5],[summary,2]];
    const scores=Object.entries(subjects).map(([id,pattern])=>{
      let score = related?.domain===id ? 10 : 0;
      for(const [value,weight] of sources) if(pattern.test(value)) score+=weight;
      // Open-source work also belongs to the field of its subject.
      if(id==='engineering' && tags.some(k=>/^(open[- ]source|開源貢獻|开源贡献)$/i.test(k))) score-=6;
      if(id==='safety' && tags.some(k=>/^(AI (?:safety|security|安全))$/i.test(k))) score+=8;
      if(id==='agents' && /\bagent skills?\b/i.test(category+' '+summary)) score+=1;
      return {id,score};
    }).sort((a,b)=>b.score-a.score);
    if(scores[0].score>0) return scores[0].id;
    return ['project','post'].includes(kind) ? 'engineering' : 'research';
  }

  // Optional aliases and translations for recurring concepts. Unknown
  // author tags are always kept, including multi-word names and C++ / C#.
  const vocabulary = [
    ['AI agents','AI 代理','AI 智能体',/\b(?:ai |coding |llm )?agents?\b(?! skills?)|AI 代理|智能[體体]/i,'AI agent','LLM agents','LLM agent'],
    ['AI safety','AI 安全','AI 安全',/AI (?:security|safety|安全)/i,'AI security'],
    ['VLM','VLM','VLM',/\b(?:vlms?|vision[- ]language (?:models?|reasoning))\b|視覺語言模型|视觉语言模型/i,'vision-language models','vision-language model','VLMs'],
    ['Computer vision','電腦視覺','计算机视觉',/computer[- ]vision|電腦視覺|计算机视觉/i],
    ['Agent Skills','Agent Skills','Agent Skills',/\bagent skills?\b/i,'Agent Skill'],
    ['Open source','開源','开源',/open[- ]source|開源|开源/i,'開源貢獻','开源贡献','open-source'],
    ['CoT','CoT','CoT',/\b(?:cot|chain[- ]of[- ]thought)\b|思考鏈|思维链/i,'chain of thought','chain-of-thought'],
    ['AI image detection','生成圖偵測','生成图检测',/generated image detection|生成圖偵測|生成图检测/i,'AI-generated image detection','AI 生成圖偵測','AI 生成图侦测'],
    ['Visual tokens','視覺 Token','视觉 Token',/visual tokens?|視覺 token|视觉 token/i,'visual token reduction','視覺 token 壓縮','视觉 token 压缩'],
    ['Efficiency','推論效率','推理效率',/\befficiency\b|推論效率|推理效率/i,'輕量化','轻量化'],
    ['Video','影片理解','视频理解',/\bvideo\b|影片理解|视频理解/i,'video understanding','long video','長影片','长影片'],
    ['Robustness','穩健性','鲁棒性',/\brobust(?:ness)?\b|穩健性|鲁棒性/i,'稳健性'],
    ['Tool calling','工具呼叫','工具调用',/tool (?:calls?|parameter)|background tools|工具呼叫|工具调用/i],
    ['Low light','低光增強','低光增强',/low[- ]light|低光/i,'low-light enhancement'],
    ['Image processing','影像處理','图像处理',/image (?:processing|enhancement)|homography|影像處理|图像处理/i],
    ['Evidence','證據分析','证据分析',/\bevidence\b|證據|证据/i],
    ['Evaluation','模型評估','模型评估',/\bevaluation\b|模型評估|模型评估/i],
    ['Testing','軟體測試','软件测试',/\b(?:(?:failed|unit|regression|integration|software|automated) tests?|test suite)\b|軟體測試|软件测试/i],
    ['Taiwan GSAT','學測','学测',/\bGSAT\b|學測|学测/i,'GSAT'],
    ['Guardrails','安全護欄','安全护栏',/\bguardrails?\b|護欄|护栏/i],
    ['Audit trails','稽核紀錄','审计记录',/\b(?:audit(?:able)?|flight recorder)\b|稽核|审计/i],
    ['Research tools','研究工具','研究工具',/scholarly|research (?:workflow|tools?|meeting)|研究工具/i],
    ['Browser AI','瀏覽器推論','浏览器推理',/\bbrowser\b|瀏覽器|浏览器/i],
    ['Color','色彩','色彩',/\bcolou?rs?\b|色彩/i],
    ['Debugging','除錯','调试',/\bdebugging\b|除錯|调试/i],
    ['System design','系統設計','系统设计',/system design|系統設計|系统设计/i]
  ];
  const aliases = new Map();
  for(const row of vocabulary) {
    for(const alias of row) if(typeof alias==='string') aliases.set(normalize(alias),row);
  }
  // Match new product names, acronyms and technical spellings even if no
  // author-supplied tags or translation dictionary entries exist for them.
  const technical = /\b(?:[a-zA-Z]*[A-Z][a-zA-Z0-9]*[A-Z0-9][a-zA-Z0-9-]*|[A-Za-z]+[0-9][a-zA-Z0-9-]*|[A-Za-z]+\.js|Python|Rust|Windows|Linux|Gemini|Dify|Docker|Kubernetes|kornia|React|Transformer[s]?|PyTorch)\b/g;
  const noise = /^(AI(?:-[a-z]+)?|PRs?|PDFs?|GPU|CPU|URL|ID|GB|MB|GBs|NaN|A100s?|CLI|DB|RGB|V\d+|SHIPPABLE)$/i;

  function build(locale) {
    const segment = String(locale).toLowerCase();
    const lang = locales.find(k=>k.toLowerCase()===segment) || 'en';
    const col = locales.indexOf(lang);
    const suffix = lang==='en' ? '' : lang.toLowerCase()+'/';
    const works=[], seen=new Set(), labels=new Map(), projects=[];
    const local = (value,key) => text(value) || text(value?.[key]) || text(value?.en) || text(value?.['zh-TW']) || text(value?.['zh-CN']);

    function add(item, source, kind, id, title, href) {
      // Different collections may legitimately use the same slug.
      const uid=(kind==='reading'?'post':kind)+'/'+id;
      if(!title || seen.has(uid)) return;
      seen.add(uid);
      const name = local(source.name || source.title,'en') || title;
      const category = text(source.category) || text(item.category);
      const summary = ['description','summary','paper','tldr','abstract'].map(k=>local(source[k],'en')).join(' ');
      const tags = explicit(source), translated = explicit(item);
      if(!tags.length) tags.push(...translated);
      const fields = [name,category,summary].join(' ');
      const related = kind==='project' ? null : projects.find(p=>
        p.id===source.project || p.pattern.test(name) || tags.some(t=>p.pattern.test(t)));
      const domain=classify(kind,category,tags,name,summary,related);

      const keys=new Set();
      function keyword(raw,localized) {
        const word=text(raw);
        if(!word || !/[\p{L}\p{N}]/u.test(word)) return;
        const row=aliases.get(normalize(word));
        const key=normalize(row?.[0] || word);
        if(!labels.has(key)) labels.set(key,row?.[col] || localized || word);
        keys.add(labels.get(key));
      }
      // Retain all explicit metadata. Only inferred extras have a budget.
      tags.forEach((tag,i)=>keyword(tag,translated.length===tags.length ? translated[i] : ''));
      if(category && !Object.values(subjects).some(re=>re.test(category)) && !aliases.has(normalize(category))) {
        keyword(category,text(item.category));
      }
      if(related) keyword(related.name);
      if(kind==='project' && /^\S+$/.test(name) && name.length<=26) keyword(name);
      for (const row of vocabulary) {
        if(keys.size>=6) break;
        if(row[3].test(fields)) keyword(row[0]);
      }
      for (const match of fields.matchAll(technical)) {
        if(keys.size>=6) break;
        if(!noise.test(match[0])) keyword(match[0]);
      }
      // Untagged entries can introduce completely new lowercase/CJK subjects.
      if(!keys.size) {
        const subject=name.split(/[：:|，,。?!？！]|\s[-–—]\s/)[0].trim();
        keyword(category || subject.slice(0,36) || name);
        if(!keys.size) keyword(domains[domain][0],domains[domain][col]);
      }
      const work={id,title,kind,domain,tags:[...keys],href};
      const repo=repoName(kind==='project'?item.url:item.links?.code) || related?.repo;
      if(repo) work.repo=repo;
      if(/^\d{4}-\d{2}-\d{2}$/.test(item.date)) work.date=item.date;
      works.push(work);
      if(kind==='project') {
        const short=name.split(' - ')[0].trim() || name;
        const escaped=short.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
        projects.push({id,name:short,domain,repo,pattern:new RegExp('(?:^|[^a-z0-9])'+escaped+'(?![a-z0-9])','i')});
      }
    }

    function collect(registry,kind) {
      const isProject=kind==='project', field=isProject?'id':'slug';
      // Read the same base edition in each language to avoid classifying
      // translations separately. Only link to an actual local edition.
      const canonical=new Map();
      for(const key of locales) {
        for(const entry of list(registry?.[key])) {
          if(!isPublic(entry)) continue;
          const id=entry[field], original=canonical.get(id);
          if(!original) canonical.set(id,entry);
          else if(!explicit(original).length && explicit(entry).length) {
            canonical.set(id,{...original,tags:explicit(entry)});
          }
        }
      }
      for(const item of list(registry?.[lang])) {
        if(!isPublic(item) || !validId(item[field])) continue;
        const id=item[field], source=canonical.get(id)||item;
        if(isProject) {
          add(item,source,kind,id,text(item.name),'/p/'+id+'/'+suffix);
        } else {
          if(kind==='post' && !['paper','post'].includes(item.type)) continue;
          const base=kind==='post'?'blog':'notes';
          // A zh-TW-only blog entry is also listed by the English feed.
          const edition=kind==='post' && lang==='en' && item.lang==='zh-TW' ? 'zh-TW' : lang;
          if(item.url!=='/'+base+'/'+edition.toLowerCase()+'/'+id+'/') continue;
          add(item,source,item.type==='paper'?'reading':kind,id,text(item.title),item.url);
        }
      }
    }
    collect(window.NIANSIA_PROJECTS,'project');
    collect(window.NIANSIA_NOTES,'note');
    collect(window.NIANSIA_BLOG?.posts,'post');
    for(const paper of list(window.NIANSIA_PUBS?.papers)) {
      if(!isPublic(paper) || !validId(paper.id) || !['published','accepted','preprint'].includes(paper.status)) continue;
      const link=[paper.links?.paper,paper.links?.arxiv].find(s=>typeof s==='string' && /^https:\/\/[\w.-]+(?:\/[^\s]*)?$/i.test(s));
      const href=paper.page ? '/paper/'+paper.id+'/'+suffix : link || '/'+suffix+'#papers';
      add(paper,paper,'publication',paper.id,local(paper.title,lang),href);
    }
    return {
      domains: Object.entries(domains).map(([id,names])=>({id,label:names[col],short:names[col||3]})),
      works
    };
  }
  window.NiansiaAtlasData = {build};
})();
