/**
 * 工具数据定义
 *
 * 所有工具的配置对象集中在此文件中定义。
 * tool-registry.js 从此文件导入数据并提供查询函数。
 */

const TOOLS = [
  // ── 计算机网络 ──
  {
    id: 'subnet-calc',
    category: 'network',
    name: '子网计算器',
    icon: '',
    description: 'IP 与掩码子网划分、二进制对照',
    route: '/package-tools/subnet-calc/subnet-calc',
    available: true,
    featured: true,
    tagline: '算网络号、广播地址和可用主机范围',
    taglineDetail: '输入 IP 和掩码，算出网络号、广播地址和主机范围，顺带列出 32 位二进制对照和 AND 运算过程。',
    tags: ['#可视化', '#交互式'],
    difficulty: 'medium',
    hasSlowStartup: true,
    intro: {
      valueProp: '填一个 IP 和子网掩码，直接得出网络地址、广播地址和可用主机范围，下面还附着 32 位二进制对照。',
      features: [
        '自动换算网络号、广播地址、可用主机数和地址类别',
        '32 位二进制分段展示，可单步播放 IP 与掩码的按位 AND 运算'
      ],
      prerequisites: '了解 IPv4 点分十进制和 /24 这类前缀写法。',
      useCases: [
        '做计网作业或刷题时核对子网划分答案',
        '排查局域网 IP 和掩码有没有配错网段'
      ]
    },
    order: 1
  },
  {
    id: 'tcp-viz',
    category: 'network',
    name: 'TCP 动画机',
    icon: '',
    description: '三次握手、四次挥手与丢包快重传',
    route: '/package-tools/tcp-viz/tcp-viz',
    available: true,
    featured: true,
    tagline: '三次握手、四次挥手与丢包快重传',
    taglineDetail: '回放三次握手、四次挥手和丢包快重传，每步都标明 SEQ/ACK 序号和两端状态变化。',
    tags: ['#可视化', '#交互式', '#面试必考'],
    difficulty: 'medium',
    intro: {
      valueProp: '把 TCP 建连、断连和丢包快重传拆成单步动画，每发一个包都能看到序号和状态怎么跳。',
      features: [
        '覆盖三次握手、四次挥手、正常滑动窗口和丢包快重传',
        '同步标出每一步的 SEQ、ACK 和客户端/服务端状态',
        '附带常见面试考题的简短笔记'
      ],
      prerequisites: '大概听过 SYN、ACK、FIN 这几个标志位。',
      useCases: [
        '记混 FIN_WAIT、CLOSE_WAIT、TIME_WAIT 状态时对照着看',
        '复习三次重复 ACK 怎么触发快重传'
      ]
    },
    order: 2
  },
  {
    id: 'tls-viz',
    category: 'network',
    name: 'TLS 动画机',
    icon: '',
    description: 'TLS 1.3 握手、证书链与密钥派生',
    route: '/package-tools/tls-viz/tls-viz',
    available: true,
    featured: false,
    tagline: 'TLS 1.3 握手流程、证书校验与密钥派生',
    taglineDetail: '内置初次握手、PSK 恢复和中间人告警三种场景，可看报文载荷以及 ECDHE 到 HKDF 的密钥派生过程。',
    tags: ['#可视化', '#交互式', '#计算机网络'],
    difficulty: 'medium',
    intro: {
      valueProp: '拆解 TLS 1.3 握手期间来回发了什么消息，证书在哪一步校验、会话密钥又是怎么派生的。',
      features: [
        '支持初次握手、PSK 会话恢复、中间人告警三种场景切换',
        '每条消息可展开查看字段说明和对应考点',
        '展示从 ECDHE 共享密钥到 HKDF 派生出流量密钥的步骤'
      ],
      prerequisites: '对 HTTPS 和非对称加密有个基本印象即可。',
      useCases: [
        '搞清楚为什么 TLS 1.3 初次握手只需要 1-RTT',
        '对比完整握手和 PSK 恢复省掉了哪些步骤',
        '看懂证书域名不匹配时客户端为什么会直接发 Fatal Alert'
      ]
    },
    order: 3
  },
  {
    id: 'dns-viz',
    category: 'network',
    name: 'DNS 解析器',
    icon: '',
    description: '域名解析过程、递归与迭代查询',
    route: '/package-tools/dns-viz/dns-viz',
    available: true,
    featured: false,
    tagline: '域名怎么一步步查到 IP，含缓存与 CNAME',
    taglineDetail: '输个域名看它怎么从根服务器查到权威服务器，支持普通递归、缓存命中和 CNAME 跳转三种情况。',
    tags: ['#可视化', '#交互式'],
    difficulty: 'medium',
    intro: {
      valueProp: '输入一个域名，跟着看本地解析器怎么问根服务器、顶级域服务器和权威服务器，直到拿到 IP。',
      features: [
        '完整走一遍 根 → TLD → 权威服务器 的迭代查询',
        '包含首次查询、命中本地缓存、CNAME 别名链三种场景'
      ],
      prerequisites: '知道域名按层级从右往左划分（比如 .com 下面是 example.com）。',
      useCases: [
        '分清客户端的递归查询和解析器的迭代查询有什么区别',
        '理解 TTL 缓存和 CNAME 跳转是怎么生效的'
      ]
    },
    order: 4
  },
  {
    id: 'http-parser',
    category: 'network',
    name: 'HTTP 解析器',
    icon: '',
    description: '请求/响应报文拆解与状态码速查',
    route: '/package-tools/http-parser/http-parser',
    available: true,
    featured: false,
    tagline: '拆分请求和响应报文，附常用状态码',
    taglineDetail: '粘贴原始报文或选示例，自动区分请求与响应，逐行解释首行和各头部字段，另附 17 个常见状态码速查。',
    tags: ['#可视化', '#交互式', '#计算机网络'],
    difficulty: 'easy',
    intro: {
      valueProp: '把原始 HTTP 文本粘贴进去，按首行、头部和报文体拆开，顺手标出常见字段的用途。',
      features: [
        '自动识别请求还是响应报文，并检查空行、Host 头和 Content-Length',
        '内置 8 个常见报文示例，包括 GET、POST、重定向和报错响应',
        '底部附 17 个常用状态码，按 1xx 到 5xx 分类翻查'
      ],
      prerequisites: '看过几次浏览器抓包里的 HTTP 文本就行，没看过也能拿示例试。',
      useCases: [
        '记不清某个请求头或状态码含义时随手查一下',
        '初学 HTTP 协议，拿真实报文对照首行、头部和空行格式'
      ]
    },
    order: 5
  },
  {
    id: 'ip-fragment',
    category: 'network',
    name: 'IP 分片可视化',
    icon: '',
    description: 'IP 报文分片、MTU 与片偏移计算',
    route: '/package-tools/ip-fragment/ip-fragment',
    available: true,
    featured: false,
    tagline: '调报文大小和 MTU，看分片偏移与重组',
    taglineDetail: '拖动报文大小和 MTU 滑块后点击分片，可看每片的 ID、MF 和片偏移计算，并演示接收端重组过程。',
    tags: ['#可视化', '#交互式'],
    difficulty: 'medium',
    intro: {
      valueProp: '自己调报文长度和链路 MTU，看超过上限的数据报怎么被切开、每片偏移怎么算、收到后又怎么拼回原样。',
      features: [
        '调节报文大小和 MTU，自动换算单片最大载荷和预计片数',
        '列出每片的标识、MF 标志、字节范围和片偏移，可展开计算式',
        '支持演示接收端按偏移把各片重新拼成完整报文'
      ],
      prerequisites: '知道 IP 头部默认 20 字节、MTU 是链路最大传输单元。',
      useCases: [
        '做 408 或计网计算题时验算片偏移和 MF 标志位',
        '弄明白为什么分片载荷长度必须按 8 字节对齐'
      ]
    },
    order: 6
  },
  {
    id: 'nat-viz',
    category: 'network',
    name: 'NAT 模拟器',
    icon: '',
    description: 'SNAT、NAPT 与端口映射模拟',
    route: '/package-tools/nat-viz/nat-viz',
    available: true,
    featured: false,
    tagline: '内网转公网的过程：SNAT、NAPT 与端口映射',
    taglineDetail: '模拟单机上网、多机共用公网 IP 和端口映射三种情况，观察报文穿过 NAT 时的地址改写与映射表更新。',
    tags: ['#可视化', '#交互式', '#计算机网络'],
    difficulty: 'medium',
    hasSlowStartup: true,
    intro: {
      valueProp: '看内网发出的包经过路由器时怎么改写源 IP 和端口，响应回来后又怎么查表送回原来的机器。',
      features: [
        '内置单机外出、多机共用公网 IP、端口映射 Web 服务三个场景',
        '一步步展示报文在 LAN、NAT 路由器和 WAN 之间改写了哪些字段',
        'NAT 映射表随步骤更新，方便对照端口号是怎么复用的'
      ],
      prerequisites: '分得清内网 IP、公网 IP 和端口号。',
      useCases: [
        '理清多台内网设备共用一个公网 IP 时，回包怎么不会串台',
        '对比普通上网（SNAT/NAPT）和端口映射（DNAT）的方向差别'
      ]
    },
    order: 7
  },
  {
    id: 'nginx-gen',
    category: 'network',
    name: 'Nginx 配置生成器',
    icon: '',
    description: '填表单生成 Nginx server 配置',
    route: '/package-tools/nginx-gen/nginx-gen',
    available: true,
    featured: true,
    tagline: '填参数直接出可用的 Nginx server 配置',
    taglineDetail: '按需勾选 HTTPS、反向代理和 HTTP 跳转等选项，填完域名与路径即可生成可直接复制的 server 配置。',
    tags: ['#实用工具'],
    difficulty: 'easy',
    intro: {
      valueProp: '上线新站点配 Nginx 时不用到处翻旧配置，填好域名、端口和证书路径就能直接生成 server 块。',
      features: [
        '覆盖静态站点、HTTPS、反向代理、HTTP 自动跳 HTTPS 等常用模板',
        '支持切换 Nginx 新旧版本 HTTP/2 写法和安全头选项',
        '生成后可直接复制，底部附常见上线检查项'
      ],
      prerequisites: '知道 server 块放哪、会跑 nginx -t 就够用。',
      useCases: [
        '给新域名快速写一份带 SSL 或反向代理的基础配置',
        '对照生成的配置熟悉常用指令写法'
      ]
    },
    order: 8
  },

  // ── 操作系统 ──
  {
    id: 'cpu-sched',
    category: 'os',
    name: '进程调度可视化',
    icon: '',
    description: 'FCFS/SJF/RR/MFQ 调度与甘特图',
    route: '/package-tools/cpu-sched/cpu-sched',
    available: true,
    featured: false,
    tagline: '对比 FCFS、SJF、RR 和多级反馈队列',
    taglineDetail: '在 FCFS、SJF、RR 和多级反馈队列间切换，回放甘特图，并把周转时间、等待时间和利用率拿来跟 FCFS 对比。',
    tags: ['#可视化', '#交互式', '#操作系统'],
    difficulty: 'medium',
    intro: {
      valueProp: '同一组进程丢进四种调度算法里跑甘特图，顺带算出平均周转时间和等待时间，看看哪种更合适。',
      features: [
        '支持 FCFS、SJF、时间片可调的 RR 以及三层队列 MFQ',
        '进程列表可手动改到达时间和运行时间，也能随机生成',
        '汇总周转时间、等待时间、CPU 利用率和吞吐量，并标出相对 FCFS 的增减'
      ],
      prerequisites: '明白到达时间、服务时间和周转时间这几个基本定义。',
      useCases: [
        '做操作系统调度大题时核对甘特图和平均等待时间',
        '比较时间片设大设小对轮转调度的影响'
      ]
    },
    order: 1
  },
  {
    id: 'mem-paging',
    category: 'os',
    name: '内存分页可视化',
    icon: '',
    description: '页表查询、缺页中断与 LRU/FIFO',
    route: '/package-tools/mem-paging/mem-paging',
    available: true,
    featured: false,
    tagline: '逻辑地址转物理地址，模拟缺页与 LRU/FIFO',
    taglineDetail: '设好页大小和物理帧数，输入十六进制逻辑地址序列，跟着看拆页号、查页表和 LRU/FIFO 缺页置换。',
    tags: ['#可视化', '#交互式', '#操作系统'],
    difficulty: 'medium',
    intro: {
      valueProp: '给一串十六进制逻辑地址，一步步拆出页号和偏移，查页表、算物理地址，缺页时按 LRU 或 FIFO 淘汰旧页。',
      features: [
        '页大小和物理帧数可调，自动把逻辑地址拆成页号与页内偏移',
        '每步标出是命中还是缺页中断，以及被换出去的是哪一页',
        '可在 LRU 和 FIFO 之间切换，对比缺页次数与缺页率'
      ],
      prerequisites: '先记住逻辑地址由“页号 + 页内偏移”两部分拼成。',
      useCases: [
        '手算地址翻译或页面置换题时拿来验算',
        '对比同一访问序列下 LRU 和 FIFO 淘汰顺序的差别'
      ]
    },
    order: 2
  },
  {
    id: 'deadlock',
    category: 'os',
    name: '死锁模拟器',
    icon: '',
    description: '资源分配图与银行家算法',
    route: '/package-tools/deadlock/deadlock',
    available: true,
    featured: false,
    tagline: '画资源分配图判环，用银行家算法查安全序列',
    taglineDetail: '包含资源分配图和银行家算法两块：前者可加点连边检测死锁环，后者填完矩阵自动算 Need 并找安全序列。',
    tags: ['#可视化', '#交互式', '#操作系统'],
    difficulty: 'medium',
    hasSlowStartup: true,
    intro: {
      valueProp: '一边可以自己加进程和资源连线测死锁环，另一边能填银行家算法矩阵，一步步查系统安不安全。',
      features: [
        '资源分配图支持增删节点、拖拽排版、连请求边/分配边并高亮死锁环',
        '银行家算法填好 Max、Allocation、Available 后自动算出 Need 并输出安全序列',
        '两种模式都带了几个现成例子，点一下就能跑'
      ],
      prerequisites: '了解进程占用与申请资源的基本关系。',
      useCases: [
        '练银行家算法题时核对 Need 矩阵和每步 Work 向量变化',
        '自己搭一个环路，看多实例资源和单实例资源判死锁的区别'
      ]
    },
    order: 3
  },
  {
    id: 'disk-sched',
    category: 'os',
    name: '磁盘调度可视化',
    icon: '',
    description: 'SCAN/C-SCAN/LOOK/C-LOOK 寻道对比',
    route: '/package-tools/disk-sched/disk-sched',
    available: true,
    featured: false,
    tagline: '对比 SCAN、C-SCAN、LOOK 和 C-LOOK 的寻道距离',
    taglineDetail: '输入磁道请求序列和磁头起点，回放 SCAN、C-SCAN、LOOK、C-LOOK 的移动轨迹，跑完后汇总对比总寻道长度。',
    tags: ['#可视化', '#交互式', '#操作系统'],
    difficulty: 'medium',
    intro: {
      valueProp: '输一组柱面号，选好磁头起点和初始方向，看四种电梯/循环算法分别怎么走、总共移动多少磁道。',
      features: [
        '支持 SCAN、C-SCAN、LOOK、C-LOOK 四种算法切换和方向设置',
        '在磁道数轴上逐步画出磁头往返路径',
        '跑完自动列出四种算法的总寻道长度，方便放一起比'
      ],
      prerequisites: '了解磁道号范围和寻道长度的计算方式即可。',
      useCases: [
        '搞混 SCAN 和 LOOK 要不要走到 0/199 端点时直接跑一遍',
        '408 刷题时核对平均寻道长度有没有算漏回程距离'
      ]
    },
    order: 4
  },
  {
    id: 'sync-viz',
    category: 'os',
    name: '同步互斥演示',
    icon: '',
    description: '生产者-消费者与信号量 P/V 操作',
    route: '/package-tools/sync-viz/sync-viz',
    available: true,
    featured: false,
    tagline: '用生产者-消费者看懂信号量 P/V 操作',
    taglineDetail: '基于生产者-消费者模型，观察 full、empty、mutex 三个信号量如何控制环形缓冲区读写，记录每条 P/V 阻塞与唤醒。',
    tags: ['#可视化', '#交互式', '#操作系统'],
    difficulty: 'medium',
    intro: {
      valueProp: '通过生产者-消费者模型，边看缓冲区读写，边看 full、empty、mutex 三个信号量什么时候阻塞、什么时候唤醒。',
      features: [
        '可调缓冲区大小、生产间隔和消费间隔，制造队满或队空',
        '环形缓冲区显示生产和消费指针位置，等待队列标出当前阻塞方',
        '操作日志逐条记录 P/V 动作，支持自动播放和单步推进'
      ],
      prerequisites: '记住 P 是申请资源（减 1）、V 是释放资源（加 1）就能跟上。',
      useCases: [
        '学 PV 操作时观察为什么先 P(empty/full) 再 P(mutex)',
        '调快生产或消费速度，看缓冲区满/空时等待队列怎么变化'
      ]
    },
    order: 5
  },

  // ── 密码学 ──
  {
    id: 'rsa-calc',
    category: 'crypto',
    name: 'RSA 演算器',
    icon: '',
    description: 'RSA 密钥生成、模幂运算与数论推导',
    route: '/package-tools/rsa-calc/rsa-calc',
    available: true,
    featured: false,
    tagline: '选两个小素数，手推 RSA 密钥和加解密',
    taglineDetail: '选两个小素数就能推演完整 RSA 过程，展开查看欧拉函数、扩展欧几里得求模逆和快速幂分解，也支持短 ASCII 加解密。',
    tags: ['#交互式', '#进阶'],
    difficulty: 'advanced',
    intro: {
      valueProp: '挑两个小素数 p 和 q，工具会把密钥生成、模逆求解和加解密的每一步算式都列出来。',
      features: [
        '支持 3~997 范围内的素数输入或下拉选取，并提示弱密钥风险',
        '可展开 φ(n)、扩展欧几里得除法步骤和快速幂二进制拆解',
        '除了单个整数，也支持短 ASCII 文本逐字符加密和还原'
      ],
      prerequisites: '提前了解取模运算和欧拉函数 φ(n)，看中间推导会顺很多。',
      useCases: [
        '密码学作业要求手算小素数 RSA 时拿来对照中间步骤',
        '看看扩展欧几里得算法怎么把私钥 d 算出来'
      ]
    },
    order: 1
  },
  {
    id: 'aes-viz',
    category: 'crypto',
    name: 'AES 演示',
    icon: '',
    description: 'AES-128 四步轮变换与密钥扩展',
    route: '/package-tools/aes-viz/aes-viz',
    available: true,
    featured: false,
    tagline: '看 AES-128 每轮四步变换和密钥扩展',
    taglineDetail: '填入 16 字节明文和密钥，按轮次单步查看 SubBytes、ShiftRows、MixColumns 和 AddRoundKey，附 W[0..43] 密钥扩展。',
    tags: ['#可视化', '#进阶'],
    difficulty: 'advanced',
    intro: {
      valueProp: '输入 16 字节明文和密钥，按轮次、按步骤翻看 4×4 状态矩阵怎么一步步加密成密文。',
      features: [
        '内置 FIPS 197 标准测试向量，以及全零、全 FF 预设',
        '逐轮展示 SubBytes、ShiftRows、MixColumns（末轮跳过）和 AddRoundKey',
        '底部可展开 W[0..43] 全部 44 个轮密钥字的扩展过程'
      ],
      prerequisites: '会看十六进制字节，了解异或（XOR）运算。',
      useCases: [
        '自己写 AES-128 代码时，拿 FIPS 197 向量逐轮核对中间状态',
        '分清列混合和行移位分别改了矩阵里哪些位置'
      ]
    },
    order: 2
  },
  {
    id: 'dh-viz',
    category: 'crypto',
    name: 'DH 密钥交换',
    icon: '',
    description: 'Diffie-Hellman 协商与 MITM 攻击',
    route: '/package-tools/dh-viz/dh-viz',
    available: true,
    featured: false,
    tagline: 'Alice 和 Bob 怎么公开协商密钥，附中间人攻击',
    taglineDetail: '选定素数和本原根后，查看 Alice 和 Bob 如何交换公钥算出相同密钥；也可切到中间人模式看 Eve 怎么替换公钥。',
    tags: ['#可视化', '#进阶'],
    difficulty: 'advanced',
    intro: {
      valueProp: '演示 Alice 和 Bob 怎么在公开信道上只交换公钥，就各自算出同一把密钥，以及不认证公钥时为什么会遭中间人攻击。',
      features: [
        '素数 p、本原根 g 和双方私钥都能自己改，公钥和共享密钥自动更新',
        '支持切到 MITM 场景，看 Eve 怎么同时和两边各建一把密钥',
        '附带离散对数暴力搜索面板，能直接看到 p 变大后要试多少次'
      ],
      prerequisites: '看懂 g^a mod p 这种模幂写法就行。',
      useCases: [
        '理解为什么窃听者拿到公开参数和公钥也算不出共享密钥',
        '弄明白为什么 DH 交换必须配合数字证书防中间人'
      ]
    },
    order: 3
  },
  {
    id: 'sha256-viz',
    category: 'crypto',
    name: 'SHA-256 演示',
    icon: '',
    description: '64 轮压缩函数与雪崩效应',
    route: '/package-tools/sha256-viz/sha256-viz',
    available: true,
    featured: false,
    tagline: '跟踪 64 轮压缩运算，顺便测雪崩效应',
    taglineDetail: '输入任意文本，单步跟踪 64 轮压缩函数里的消息扩展和工作变量变化，并翻转首字节 1 bit 测试雪崩效应。',
    tags: ['#可视化', '#进阶'],
    difficulty: 'advanced',
    intro: {
      valueProp: '输一段文字，单步查看 SHA-256 64 轮压缩里消息扩展 W[t]、轮常数 K[t] 和 8 个工作寄存器 a~h 怎么更新。',
      features: [
        '单步或自动播放 64 轮压缩过程，标出每轮 T1、T2 和寄存器变化',
        '自动把输入首字节翻转 1 bit，算出两条摘要的比特差异比例（雪崩效应）'
      ],
      prerequisites: '认识十六进制，知道哈希函数会把任意输入压成固定长度摘要。',
      useCases: [
        '对照标准公式看懂 SHA-256 一轮压缩里各个变量怎么参与运算',
        '改一个字母看看输出的 256 位摘要翻了多少位'
      ]
    },
    order: 4
  },
  {
    id: 'crypto-tools',
    category: 'crypto',
    name: '密码工具箱',
    icon: '',
    description: '凯撒、维吉尼亚与栅栏密码',
    route: '/package-tools/crypto-tools/crypto-tools',
    available: true,
    featured: false,
    tagline: '凯撒、维吉尼亚、栅栏加解密与词频统计',
    taglineDetail: '支持凯撒、维吉尼亚和栅栏三种古典密码的加解密，提供凯撒和栅栏的暴力枚举，以及字母频率柱状图。',
    tags: ['#交互式', '#实用工具'],
    difficulty: 'easy',
    intro: {
      valueProp: '把三种最经典的古典密码放一起，加密、解密、穷举和字母频率分析都能顺手试。',
      features: [
        '包含凯撒（1-25 移位）、维吉尼亚（字母密钥）和栅栏（2-20 栏）',
        '凯撒可列出全部 25 种移位，栅栏可枚举所有栏数结果',
        '凯撒与维吉尼亚附带密文字母频率柱状图，和标准英文频率并排对照'
      ],
      prerequisites: '零门槛，直接拿内置英文句子试就行。',
      useCases: [
        '密码学入门练手，对比单表代换、多表代换和换位密码的区别',
        '看字母频率分布为什么能攻破凯撒密码'
      ]
    },
    order: 5
  },

  // ── 算法 & 数据结构 ──
  {
    id: 'sort-viz',
    category: 'algo',
    name: '排序可视化',
    icon: '',
    description: '选择、冒泡与快速排序动画',
    route: '/package-tools/sort-viz/sort-viz',
    available: true,
    featured: true,
    tagline: '选择、冒泡、快排的逐步比较与交换',
    taglineDetail: '动画回放选择排序、冒泡排序和快速排序的每次比较与交换，支持自定义数字、随机生成和调节速度。',
    tags: ['#可视化', '#交互式'],
    difficulty: 'easy',
    intro: {
      valueProp: '用柱状图慢放选择、冒泡、快排三种排序，每一步在比哪两个数、换了哪两个数都标在下面。',
      features: [
        '支持手动输入数组或按 5~20 个随机生成',
        '可单步前进/后退或调速播放，同步统计比较次数和交换次数'
      ],
      prerequisites: '认识数组和下标就能看懂。',
      useCases: [
        '初学排序时看清快排怎么选基准做分区',
        '拿同一组逆序或近乎有序的数组，对比三种算法的比较和交换次数'
      ]
    },
    order: 1
  },
  {
    id: 'ds-viz',
    category: 'algo',
    name: '数据结构可视化',
    icon: '',
    description: 'BST、栈队列、哈希表与图遍历',
    route: '/package-tools/ds-viz/ds-viz',
    available: true,
    featured: true,
    tagline: '动手试 BST、栈、队列、哈希表和图遍历',
    taglineDetail: '可以在线操作 BST、栈、队列、哈希表和图，每步回放内部状态变化，图模块支持 BFS 和 DFS 遍历。',
    tags: ['#可视化', '#交互式', '#面试必考'],
    difficulty: 'medium',
    intro: {
      valueProp: '五种常见数据结构放到同一个页面里，插一个节点、删一个元素或跑一遍搜索，都能按步骤回放。',
      features: [
        'BST 支持插入、查找、删除以及前/中/后/层序四种遍历',
        '栈和队列支持单个出入或批量生成，哈希表展示链地址法冲突处理',
        '图搜索内置简单图、树形图、带环图，可切换 BFS 和 DFS'
      ],
      prerequisites: '听说过树、栈、队列、哈希表和图的基本概念即可。',
      useCases: [
        '复习 BST 删除双子节点时怎么找中序后继替换',
        '对比 BFS 队列扩散和 DFS 深入回溯的访问顺序'
      ]
    },
    order: 2
  },
  {
    id: 'bplus-viz',
    category: 'algo',
    name: 'B+ 树可视化',
    icon: '',
    description: '阶数可调的 B+ 树分裂与范围查找',
    route: '/package-tools/bplus-viz/bplus-viz',
    available: true,
    featured: false,
    tagline: '调阶数看插入分裂，支持单键和范围查找',
    taglineDetail: '阶数可在 4 到 32 之间调节，插入数据时能看到叶子和内部节点怎么分裂，查询与范围查找会高亮检索路径。',
    tags: ['#可视化', '#进阶'],
    difficulty: 'advanced',
    intro: {
      valueProp: '自己插数字看 B+ 树什么时候裂开、键怎么往上提，以及范围查询怎么沿着底部叶子链表扫过去。',
      features: [
        '阶数 m 支持 4~32 调节，可观察树高和分支数的变化',
        '高亮单键查找和 [lo, hi] 区间查询经过的节点与叶子链表',
        '底部操作日志记录每次插入有没有触发节点分裂'
      ],
      prerequisites: '最好先看过二叉搜索树，明白“阶数”决定单节点键数上限。',
      useCases: [
        '学 MySQL InnoDB 索引时理解为什么范围查询适合 B+ 树',
        '对比叶子分裂（键留在右叶）和内部节点分裂（键上推）的区别'
      ]
    },
    order: 3
  },

  // ── 编译原理 ──
  {
    id: 'regex-dfa',
    category: 'compiler',
    name: 'Regex→DFA',
    icon: '',
    description: '正则转 NFA、子集构造 DFA 与模拟',
    route: '/package-tools/regex-dfa/regex-dfa',
    available: true,
    featured: false,
    tagline: '把正则表达式先转 NFA，再子集构造出 DFA',
    taglineDetail: '支持 *、|、()、?、+ 等正则语法，按 Thompson 法生成 NFA、子集构造法转出 DFA 转移表，还能拿测试串跑匹配。',
    tags: ['#可视化', '#交互式', '#编译原理'],
    difficulty: 'advanced',
    intro: {
      valueProp: '输一条正则表达式，工具会按教材里的步骤先建 NFA、再做子集构造求 DFA，最后还能喂字符串测匹配。',
      features: [
        '支持 *、|、.、()、?、+ 等常见正则运算，附 7 个经典示例',
        '分别展示 NFA 状态图、ε-闭包与 move 的子集构造步骤、DFA 状态转移表',
        '底部可输入测试串（留空测 ε），逐步追踪 DFA 状态转移'
      ],
      prerequisites: '会写基础正则表达式，了解 NFA 和 DFA 的区别。',
      useCases: [
        '编译原理作业手算 (a|b)*abb 转 DFA 时拿来核对状态表',
        '搞清楚 ε-闭包和 move 集合是怎么一步步算出新状态的'
      ]
    },
    order: 1
  },
  {
    id: 'll1-parser',
    category: 'compiler',
    name: 'LL(1) 分析器',
    icon: '',
    description: 'FIRST/FOLLOW 集与预测分析表',
    route: '/package-tools/ll1-parser/ll1-parser',
    available: true,
    featured: false,
    tagline: '算 FIRST/FOLLOW 集、建预测表并推导输入串',
    taglineDetail: '输入上下文无关文法，自动求 FIRST/FOLLOW 集并生成预测分析表，标出冲突项，支持单步回放串分析过程。',
    tags: ['#可视化', '#交互式', '#编译原理'],
    difficulty: 'advanced',
    hasSlowStartup: true,
    intro: {
      valueProp: '填一组上下文无关文法，自动算出 FIRST/FOLLOW 集、填好预测分析表，再挑个输入串一步步看栈怎么弹和压。',
      features: [
        '支持多产生式输入和 ε 空串，自动检测左递归和 LL(1) 表项冲突',
        '分标签查看文法总览、FIRST/FOLLOW 集、预测分析表、串分析和语法树',
        '串分析支持前进一步、后退和跳到末尾，同步展示栈和输入缓冲'
      ],
      prerequisites: '熟悉产生式写法，分得清终结符和非终结符。',
      useCases: [
        '做编译原理习题时核对 FIRST/FOLLOW 集合有没有算漏 ε 或 $',
        '检查自己改写过的文法还存不存在左递归或预测表冲突'
      ]
    },
    order: 2
  },
  {
    id: 'lexer-viz',
    category: 'compiler',
    name: '词法分析器',
    icon: '',
    description: '类 C 代码 Token 化与符号表',
    route: '/package-tools/lexer-viz/lexer-viz',
    available: true,
    featured: false,
    tagline: '把类 C 代码切成 Token 流并生成符号表',
    taglineDetail: '对类 C 代码做词法扫描，源码按 Token 分类高亮，点击卡片看行列号与正则规则，并自动汇总标识符符号表。',
    tags: ['#可视化', '#编译原理'],
    difficulty: 'medium',
    intro: {
      valueProp: '把一段类 C 代码丢进去，单步看词法分析器怎么按最长匹配切出一个个 Token，并把标识符记进符号表。',
      features: [
        '源码区按关键字、标识符、字面量、运算符等类型着色',
        '点击任意 Token 卡片可查看词素、行列位置和命中的正则规则',
        '自动汇总标识符符号表，并标出未闭合注释、未闭合字符串和非法字符'
      ],
      prerequisites: '写过几行 C 或 Java 这类基础语法就够了。',
      useCases: [
        '理解最长匹配原则（比如 >= 会整体扫成一个运算符，不会拆成 > 和 =）',
        '观察注释、转义字符串和词法错误在扫描阶段怎么处理'
      ]
    },
    order: 3
  },
  {
    id: 'ast-builder',
    category: 'compiler',
    name: 'AST 构建器',
    icon: '',
    description: '算术表达式解析、AST 与 SDT 求值',
    route: '/package-tools/ast-builder/ast-builder',
    available: true,
    featured: false,
    tagline: '从算术表达式建语法树，再一步步 SDT 求值',
    taglineDetail: '输入四则运算表达式，依次经过词法分析、LL(1) 递归下降解析和 AST 构建，最后按语法制导翻译单步求值。',
    tags: ['#可视化', '#交互式', '#编译原理'],
    difficulty: 'medium',
    intro: {
      valueProp: '给一个带括号的四则运算表达式，从分词、递归下降建树一直走到语法制导求值，看看运算优先级怎么体现在树结构里。',
      features: [
        '同步展示 Token 流、每步应用的产生式以及带颜色编码的 AST 节点',
        '列出对应的语法制导翻译（SDT）规则，支持单步自底向上算节点值',
        '可切换隐藏/显示节点属性，也内置了除零报错示例'
      ],
      prerequisites: '了解四则运算优先级，对语法树有个概念就行。',
      useCases: [
        '对比 3 + 4 * 2 和 (3 + 4) * 2 建出来的 AST 结构有什么不同',
        '跟着单步求值理解综合属性怎么从叶子往根节点传'
      ]
    },
    order: 4
  }
];

module.exports = { TOOLS };
