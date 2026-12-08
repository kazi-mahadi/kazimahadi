import dotenv from 'dotenv'
dotenv.config()
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import Redis from 'ioredis'
import connectDB from '../src/config/db.js'
import Users from '../src/models/Users.model.js'
import Blog from '../src/models/Blog.model.js'
import Topic from '../src/models/Topic.model.js'

const USERS = [
    { fullName: 'Test Admin', email: 'admin@test.com', password: 'Admin@123456', role: 'ADMIN' },
    { fullName: 'Test Writer', email: 'writer@test.com', password: 'Writer@123456', role: 'WRITER' },
]

// matched by slug; existing topics are never changed.
const TOPICS = [
    { slug: 'technology', bn: ['প্রযুক্তি', 'প্রযুক্তি জগতের খবর ও বিশ্লেষণ।'], en: ['Technology', 'News and analysis from the world of technology.'] },
    { slug: 'software-engineering', bn: ['সফটওয়্যার ইঞ্জিনিয়ারিং', 'কোড, নকশা ও দল পরিচালনার অভিজ্ঞতা।'], en: ['Software Engineering', 'Lessons on code, design and working in teams.'] },
    { slug: 'cybersecurity', bn: ['সাইবার নিরাপত্তা', 'অনলাইনে নিরাপদ থাকার উপায়।'], en: ['Cybersecurity', 'How to stay safe online.'] },
    { slug: 'education', bn: ['শিক্ষা', 'শেখা ও শেখানোর নানা দিক।'], en: ['Education', 'Ideas about learning and teaching.'] },
    { slug: 'business', bn: ['ব্যবসা', 'ছোট ও বড় ব্যবসার জন্য পরামর্শ।'], en: ['Business', 'Advice for small and large businesses.'] },
]

const IMAGES = [
    'https://res.cloudinary.com/demo/image/upload/cld-sample.jpg',
    'https://res.cloudinary.com/demo/image/upload/cld-sample-2.jpg',
    'https://res.cloudinary.com/demo/image/upload/cld-sample-3.jpg',
    'https://res.cloudinary.com/demo/image/upload/cld-sample-4.jpg',
    'https://res.cloudinary.com/demo/image/upload/cld-sample-5.jpg',
    'https://res.cloudinary.com/demo/image/upload/sample.jpg',
]

const BLOGS = [
    {
        slug: 'the-future-of-artificial-intelligence', topic: 'technology', status: 'PUBLISHED', daysAgo: 21,
        en: {
            title: 'The Future of Artificial Intelligence',
            excerpt: 'AI is moving from research labs into everyday life. Here is where it helps, where it can go wrong, and how to use it responsibly.',
            content: [
                'Artificial intelligence has moved from research labs into everyday life. It suggests the next word as we type, helps doctors read medical scans, and lets small teams build products that once needed an entire department. The pace of change is fast, but the direction is clear: software is learning to assist with tasks that used to need human judgment.',
                'The biggest opportunity is not replacing people but removing repetitive work. A teacher can spend less time on paperwork and more time with students. A farmer can predict a pest outbreak days earlier. A developer can review a pull request in minutes instead of hours. In each case the person stays in charge and the tool does the heavy lifting.',
                'The risks are real too. Models can repeat the biases found in their training data, and confident answers are not always correct answers. Good practice means testing results, being open about where AI is used, and keeping a human responsible for important decisions. Used with care, AI can be one of the most useful tools of our time.',
            ],
        },
        bn: {
            title: 'কৃত্রিম বুদ্ধিমত্তার ভবিষ্যৎ',
            excerpt: 'কৃত্রিম বুদ্ধিমত্তা গবেষণাগার থেকে দৈনন্দিন জীবনে ঢুকে পড়ছে। কোথায় এটি কাজে লাগে, কোথায় ভুল হতে পারে এবং কীভাবে দায়িত্বের সঙ্গে ব্যবহার করা যায়—জেনে নিন।',
            content: [
                'কৃত্রিম বুদ্ধিমত্তা এখন আর শুধু গবেষণাগারের বিষয় নয়, আমাদের দৈনন্দিন জীবনের অংশ। টাইপ করার সময় পরের শব্দটি অনুমান করা, চিকিৎসকদের স্ক্যান বিশ্লেষণে সাহায্য করা, কিংবা ছোট একটি দলের হাতে এমন পণ্য তৈরির সুযোগ দেওয়া—যা আগে পুরো একটি বিভাগ ছাড়া সম্ভব হতো না। পরিবর্তনের গতি দ্রুত, তবে দিকটি পরিষ্কার: যে কাজে আগে মানুষের বিচারবুদ্ধি লাগত, সফটওয়্যার এখন সেখানে সহায়তা করতে শিখছে।',
                'সবচেয়ে বড় সুযোগ মানুষকে সরিয়ে দেওয়া নয়, বরং একঘেয়ে পুনরাবৃত্তিমূলক কাজ কমিয়ে আনা। একজন শিক্ষক কাগজপত্রের কাজে কম সময় দিয়ে শিক্ষার্থীদের বেশি সময় দিতে পারেন। একজন কৃষক পোকার আক্রমণের আভাস কয়েক দিন আগেই পেতে পারেন। একজন ডেভেলপার ঘণ্টার কাজ মিনিটে সেরে ফেলতে পারেন। প্রতিটি ক্ষেত্রেই নিয়ন্ত্রণ থাকে মানুষের হাতে, ভারী কাজটুকু করে যন্ত্র।',
                'ঝুঁকিও বাস্তব। প্রশিক্ষণের তথ্যে থাকা পক্ষপাত মডেল পুনরাবৃত্তি করতে পারে, আর আত্মবিশ্বাসী উত্তর মানেই সঠিক উত্তর নয়। তাই ফলাফল যাচাই করা, কোথায় এআই ব্যবহার হচ্ছে তা স্পষ্টভাবে জানানো এবং গুরুত্বপূর্ণ সিদ্ধান্তে একজন মানুষকে দায়িত্বে রাখা জরুরি। সতর্কভাবে ব্যবহার করলে এআই আমাদের সময়ের অন্যতম কার্যকর হাতিয়ার হতে পারে।',
            ],
        },
    },
    {
        slug: 'web-development-trends-to-watch', topic: 'software-engineering', status: 'PUBLISHED', daysAgo: 18,
        en: {
            title: 'Web Development Trends to Watch',
            excerpt: "Faster pages, accessible design and multilingual sites: the trends shaping how websites are built today.",
            content: [
                "Web development keeps changing, yet the goal stays the same: pages that load quickly, work for everyone, and are easy to maintain. Today's teams are leaning on server rendering, component-based interfaces and typed languages to reach that goal with fewer surprises.",
                "Three trends stand out. First, performance is treated as a feature, with attention to image size, caching and the time it takes before a page responds. Second, accessibility and internationalization are planned from the first day, so a site can serve readers in more than one language. Third, the line between frontend and backend is blurring as frameworks let developers fetch data directly on the server.",
                'None of this means chasing every new tool. The best advice remains simple: choose boring, well-supported technology, measure real users, and improve one thing at a time.',
            ],
        },
        bn: {
            title: 'ওয়েব ডেভেলপমেন্টের নতুন ধারা',
            excerpt: 'দ্রুত পেজ, সবার জন্য ব্যবহারযোগ্য ডিজাইন এবং বহুভাষিক সাইট—আজকের ওয়েবসাইট তৈরির ধারা গড়ে দিচ্ছে এই প্রবণতাগুলো।',
            content: [
                'ওয়েব ডেভেলপমেন্ট প্রতিনিয়ত বদলাচ্ছে, কিন্তু লক্ষ্য একই থাকছে: দ্রুত লোড হওয়া, সবার জন্য ব্যবহারযোগ্য এবং সহজে রক্ষণাবেক্ষণযোগ্য পেজ। এই লক্ষ্যে পৌঁছাতে এখনকার দলগুলো সার্ভার রেন্ডারিং, কম্পোনেন্টভিত্তিক ইন্টারফেস এবং টাইপযুক্ত ভাষার ওপর ভরসা করছে।',
                'তিনটি ধারা বিশেষভাবে চোখে পড়ে। প্রথমত, পারফরম্যান্সকে এখন একটি বৈশিষ্ট্য হিসেবে দেখা হয়—ছবির আকার, ক্যাশিং আর পেজ সাড়া দিতে কত সময় নেয়, সবই গুরুত্ব পায়। দ্বিতীয়ত, প্রথম দিন থেকেই অ্যাক্সেসিবিলিটি ও বহুভাষা সমর্থনের পরিকল্পনা করা হয়, যাতে একটি সাইট একাধিক ভাষার পাঠকের কাছে পৌঁছাতে পারে। তৃতীয়ত, ফ্রেমওয়ার্কগুলো সার্ভারেই সরাসরি ডেটা আনার সুযোগ দেওয়ায় ফ্রন্টএন্ড ও ব্যাকএন্ডের সীমারেখা ঝাপসা হয়ে আসছে।',
                'তবে প্রতিটি নতুন টুলের পেছনে ছোটার দরকার নেই। সেরা পরামর্শ সহজই: পরিচিত ও ভালোভাবে সমর্থিত প্রযুক্তি বেছে নিন, প্রকৃত ব্যবহারকারীদের অভিজ্ঞতা মাপুন এবং একবারে একটি বিষয় উন্নত করুন।',
            ],
        },
    },
    {
        slug: 'cybersecurity-awareness-for-everyone', topic: 'cybersecurity', status: 'PUBLISHED', daysAgo: 14,
        en: {
            title: 'Cybersecurity Awareness for Everyone',
            excerpt: 'Most attacks start with everyday habits, not clever hackers. Four simple steps to protect your accounts and what to do if something goes wrong.',
            content: [
                'Most security incidents do not begin with a clever hacker breaking through a firewall. They begin with an ordinary person clicking a convincing link, reusing a weak password or ignoring a software update. That is good news, because ordinary habits are something everyone can improve.',
                'Start with four steps. Use a unique, long password for every important account and keep them in a password manager. Turn on two-factor authentication wherever it is offered. Install updates promptly, since many attacks target problems that already have a fix. And pause before you click: check the sender, the web address and the urgency of the message.',
                'If something goes wrong, act quickly. Change the affected passwords, tell your workplace or bank, and do not feel embarrassed to report it. Organizations that make reporting safe recover faster than those that blame the person who clicked.',
            ],
        },
        bn: {
            title: 'সবার জন্য সাইবার নিরাপত্তা সচেতনতা',
            excerpt: 'বেশিরভাগ আক্রমণ শুরু হয় দৈনন্দিন অভ্যাস থেকে, চতুর হ্যাকার থেকে নয়। অ্যাকাউন্ট সুরক্ষার চারটি সহজ ধাপ এবং বিপদে পড়লে করণীয়।',
            content: [
                'বেশিরভাগ নিরাপত্তা-ঘটনা শুরু হয় না কোনো চতুর হ্যাকারের ফায়ারওয়াল ভেঙে ঢোকার মাধ্যমে। শুরু হয় একজন সাধারণ মানুষের বিশ্বাসযোগ্য দেখতে একটি লিংকে ক্লিক করা, দুর্বল পাসওয়ার্ড বারবার ব্যবহার করা কিংবা সফটওয়্যার আপডেট এড়িয়ে যাওয়া থেকে। এটা ভালো খবর, কারণ সাধারণ অভ্যাস উন্নত করা সবার পক্ষেই সম্ভব।',
                'চারটি ধাপ দিয়ে শুরু করুন। প্রতিটি গুরুত্বপূর্ণ অ্যাকাউন্টের জন্য আলাদা ও দীর্ঘ পাসওয়ার্ড ব্যবহার করুন এবং সেগুলো একটি পাসওয়ার্ড ম্যানেজারে রাখুন। যেখানে সুযোগ আছে সেখানে টু-ফ্যাক্টর অথেনটিকেশন চালু করুন। দ্রুত আপডেট ইনস্টল করুন, কারণ বহু আক্রমণ এমন দুর্বলতাকে লক্ষ্য করে যার সমাধান আগেই এসে গেছে। আর ক্লিক করার আগে একটু থামুন: প্রেরক, ওয়েব ঠিকানা এবং বার্তার তাড়াহুড়ো যাচাই করুন।',
                'কিছু ভুল হলে দ্রুত পদক্ষেপ নিন। প্রভাবিত পাসওয়ার্ড বদলান, কর্মস্থল বা ব্যাংককে জানান, আর বিষয়টি জানাতে লজ্জা পাবেন না। যে প্রতিষ্ঠানে অভিযোগ জানানো নিরাপদ, সেখানে ক্লিক করা ব্যক্তিকে দোষারোপ করা প্রতিষ্ঠানের তুলনায় সমস্যা দ্রুত সামলানো যায়।',
            ],
        },
    },
    {
        slug: 'technology-in-bangladesh', topic: 'technology', status: 'PUBLISHED', daysAgo: 11,
        en: {
            title: 'Technology in Bangladesh: How Far We Have Come',
            excerpt: 'From mobile banking to a growing startup scene, a look at how technology is changing life in Bangladesh and what challenges remain.',
            content: [
                'Over the past decade Bangladesh has changed how it uses technology. Mobile financial services brought banking to people who never had a bank account, and cheap smartphones put the internet in millions of pockets. For many families, paying a bill or sending money home is now a matter of a few taps.',
                'A growing community of freelancers, startups and software companies is also exporting skills to the world. Young developers in Dhaka, Chattogram and Sylhet are building products for local needs, from delivery and ride services to health and education apps. Local-language software matters here, because a tool that speaks Bangla reaches people an English-only tool never could.',
                'Challenges remain, including internet quality outside the cities, digital skills for women and rural communities, and trust in online services. The next chapter will depend on investing in infrastructure and in people, so that the benefits of technology are shared widely.',
            ],
        },
        bn: {
            title: 'বাংলাদেশের প্রযুক্তি: আমরা কতদূর এলাম',
            excerpt: 'মোবাইল ব্যাংকিং থেকে বিকাশমান স্টার্টআপ জগৎ—বাংলাদেশে প্রযুক্তি কীভাবে জীবন বদলাচ্ছে এবং কোন চ্যালেঞ্জগুলো এখনো রয়ে গেছে।',
            content: [
                'গত এক দশকে বাংলাদেশে প্রযুক্তি ব্যবহারের ধরন অনেক বদলে গেছে। মোবাইল আর্থিক সেবা এমন মানুষের কাছে ব্যাংকিং পৌঁছে দিয়েছে যাদের কখনো ব্যাংক হিসাবই ছিল না, আর সাশ্রয়ী স্মার্টফোন লাখো মানুষের হাতে ইন্টারনেট এনে দিয়েছে। বহু পরিবারের কাছে বিল দেওয়া বা বাড়িতে টাকা পাঠানো এখন কয়েকটি ট্যাপের ব্যাপার।',
                'ফ্রিল্যান্সার, স্টার্টআপ আর সফটওয়্যার কোম্পানির ক্রমবর্ধমান সম্প্রদায় বিশ্বজুড়ে দক্ষতা রপ্তানিও করছে। ঢাকা, চট্টগ্রাম ও সিলেটের তরুণ ডেভেলপাররা ডেলিভারি, রাইড থেকে শুরু করে স্বাস্থ্য ও শিক্ষার অ্যাপ পর্যন্ত স্থানীয় প্রয়োজনের পণ্য তৈরি করছেন। এখানে বাংলা ভাষার সফটওয়্যারের গুরুত্ব বিশাল, কারণ যে টুল বাংলায় কথা বলে সে এমন মানুষের কাছে পৌঁছায় যাদের কাছে শুধু ইংরেজির টুল কখনো পৌঁছাতে পারে না।',
                'চ্যালেঞ্জ এখনো আছে—শহরের বাইরে ইন্টারনেটের মান, নারী ও গ্রামীণ জনগোষ্ঠীর ডিজিটাল দক্ষতা এবং অনলাইন সেবার ওপর আস্থা। পরবর্তী অধ্যায় নির্ভর করবে অবকাঠামো ও মানুষের ওপর বিনিয়োগের ওপর, যাতে প্রযুক্তির সুফল সবার কাছে পৌঁছায়।',
            ],
        },
    },
    {
        slug: 'the-importance-of-education', topic: 'education', status: 'PUBLISHED', daysAgo: 8,
        en: {
            title: 'The Importance of Education in a Digital Age',
            excerpt: 'Technology widens the classroom, but learning still needs teachers, curiosity and good habits. Why education matters more than ever.',
            content: [
                'Education is the foundation on which every other kind of progress is built. It gives people the skills to earn a living, but it also teaches them how to think, question and work with others. A society that invests in learning gains more than a skilled workforce; it gains informed citizens.',
                'Technology has widened the classroom. A student in a village can now watch a lecture recorded in a city, practise English with an app, or learn programming from free online courses. Yet devices alone do not teach. Learners still need good teachers, encouragement and a habit of reading, which no gadget can replace.',
                'The most useful lesson for the digital age may be learning how to learn: staying curious, checking sources and being willing to start again when a skill becomes outdated. Schools, families and communities all share the responsibility of building that habit early.',
            ],
        },
        bn: {
            title: 'ডিজিটাল যুগে শিক্ষার গুরুত্ব',
            excerpt: 'প্রযুক্তি শ্রেণিকক্ষের পরিধি বাড়ালেও শেখার জন্য শিক্ষক, কৌতূহল ও ভালো অভ্যাস লাগে। আগের চেয়ে আজ শিক্ষা কেন আরও গুরুত্বপূর্ণ।',
            content: [
                'শিক্ষা হলো সব ধরনের অগ্রগতির ভিত্তি। এটি মানুষকে জীবিকার দক্ষতা দেয়, পাশাপাশি শেখায় কীভাবে ভাবতে, প্রশ্ন করতে এবং অন্যের সঙ্গে মিলে কাজ করতে হয়। যে সমাজ শিক্ষায় বিনিয়োগ করে সে শুধু দক্ষ কর্মীবাহিনী পায় না, পায় সচেতন নাগরিকও।',
                'প্রযুক্তি শ্রেণিকক্ষের পরিধি বাড়িয়েছে। গ্রামের একজন শিক্ষার্থী এখন শহরে রেকর্ড করা লেকচার দেখতে, অ্যাপের মাধ্যমে ইংরেজি অনুশীলন করতে কিংবা বিনামূল্যের অনলাইন কোর্স থেকে প্রোগ্রামিং শিখতে পারে। তবু শুধু ডিভাইস শেখায় না। শিক্ষার্থীর প্রয়োজন ভালো শিক্ষক, উৎসাহ এবং বই পড়ার অভ্যাস, যা কোনো যন্ত্র প্রতিস্থাপন করতে পারে না।',
                'ডিজিটাল যুগের সবচেয়ে কাজের শিক্ষা সম্ভবত শেখার কৌশল শেখা: কৌতূহলী থাকা, তথ্যের উৎস যাচাই করা এবং কোনো দক্ষতা পুরোনো হয়ে গেলে নতুন করে শুরু করতে প্রস্তুত থাকা। এই অভ্যাস ছোটবেলা থেকে গড়ে তোলার দায়িত্ব স্কুল, পরিবার ও সমাজ—সবার।',
            ],
        },
    },
    {
        slug: 'modern-software-engineering', topic: 'software-engineering', status: 'PUBLISHED', daysAgo: 5,
        en: {
            title: 'Principles of Modern Software Engineering',
            excerpt: 'Small changes, automated tests and honest reviews: the habits that help modern teams build software people can trust.',
            content: [
                'Writing code is only a small part of software engineering. The harder part is building something that other people can understand, change and trust months or years later. Modern teams therefore care as much about communication and process as they do about languages and frameworks.',
                'A few principles show up again and again. Keep changes small so they are easy to review. Write automated tests for the behaviour that matters, so refactoring does not feel risky. Release often, with monitoring in place, so problems are found while they are still small. And write down decisions, because the reason behind a design is the first thing a team forgets.',
                'Good engineering is ultimately about people. Code reviews work best as friendly conversations, and mistakes are treated as chances to improve the system rather than to blame an individual. Teams that practise this tend to ship faster and burn out less.',
            ],
        },
        bn: {
            title: 'আধুনিক সফটওয়্যার ইঞ্জিনিয়ারিংয়ের মূলনীতি',
            excerpt: 'ছোট পরিবর্তন, স্বয়ংক্রিয় টেস্ট এবং সৎ রিভিউ—যে অভ্যাসগুলো আধুনিক দলকে নির্ভরযোগ্য সফটওয়্যার বানাতে সাহায্য করে।',
            content: [
                'কোড লেখা সফটওয়্যার ইঞ্জিনিয়ারিংয়ের কেবল একটি ছোট অংশ। কঠিন অংশ হলো এমন কিছু তৈরি করা যা কয়েক মাস বা বছর পরেও অন্যরা বুঝতে, বদলাতে এবং বিশ্বাস করতে পারে। তাই আধুনিক দলগুলো ভাষা ও ফ্রেমওয়ার্কের মতোই যোগাযোগ ও প্রক্রিয়াকেও গুরুত্ব দেয়।',
                'কিছু নীতি বারবার সামনে আসে। পরিবর্তন ছোট রাখুন, যাতে পর্যালোচনা সহজ হয়। গুরুত্বপূর্ণ আচরণের জন্য স্বয়ংক্রিয় টেস্ট লিখুন, যাতে কোড গুছিয়ে নিতে গিয়ে ভয় না লাগে। মনিটরিংসহ ঘন ঘন রিলিজ করুন, যাতে সমস্যা ছোট থাকতেই ধরা পড়ে। আর সিদ্ধান্তগুলো লিখে রাখুন, কারণ কোনো নকশার পেছনের যুক্তিই দল সবার আগে ভুলে যায়।',
                'ভালো ইঞ্জিনিয়ারিং শেষ পর্যন্ত মানুষের ব্যাপার। কোড রিভিউ সবচেয়ে ভালো কাজ করে বন্ধুত্বপূর্ণ আলোচনা হিসেবে, আর ভুলকে ব্যক্তিকে দোষ দেওয়ার বদলে সিস্টেম উন্নত করার সুযোগ হিসেবে দেখা হয়। যে দল এটি চর্চা করে তারা সাধারণত দ্রুত পণ্য দেয় এবং কম ক্লান্ত হয়।',
            ],
        },
    },
    {
        slug: 'digital-transformation-for-small-businesses', topic: 'business', status: 'DRAFT', daysAgo: 3,
        en: {
            title: 'Digital Transformation for Small Businesses',
            excerpt: 'Going digital does not need a big budget. A practical way for small businesses to start, one problem at a time.',
            content: [
                'Digital transformation sounds like something only large companies do, but small businesses often gain the most from it. A neighbourhood shop that moves its records from a notebook to a simple app saves hours every week and makes fewer mistakes.',
                'A sensible plan starts with a problem, not a tool. List the tasks that take the most time, such as billing, stock counting or answering the same customer questions, and pick one to improve first. Accept digital payments, keep customer details organised, and use basic reports to see which products really sell.',
                'Change also needs people. Train staff patiently, explain why the new way is better and keep the old method available for a short while. Small, steady steps are far more likely to last than a sudden overhaul.',
            ],
        },
        bn: {
            title: 'ছোট ব্যবসার ডিজিটাল রূপান্তর',
            excerpt: 'ডিজিটাল হতে বড় বাজেট লাগে না। ছোট ব্যবসা কীভাবে একটি একটি সমস্যা ধরে বাস্তবসম্মতভাবে শুরু করতে পারে।',
            content: [
                'ডিজিটাল রূপান্তর শুনতে বড় কোম্পানির ব্যাপার মনে হলেও ছোট ব্যবসাই প্রায়ই এর থেকে সবচেয়ে বেশি লাভ পায়। পাড়ার একটি দোকান খাতার হিসাব একটি সহজ অ্যাপে নিয়ে গেলে প্রতি সপ্তাহে কয়েক ঘণ্টা বাঁচে এবং ভুলও কমে।',
                'একটি বাস্তবসম্মত পরিকল্পনা শুরু হয় সমস্যা দিয়ে, টুল দিয়ে নয়। যে কাজগুলোতে সবচেয়ে বেশি সময় যায়—যেমন বিল তৈরি, মজুত গণনা বা গ্রাহকদের একই প্রশ্নের উত্তর দেওয়া—তার তালিকা করুন এবং প্রথমে একটি বেছে উন্নত করুন। ডিজিটাল পেমেন্ট গ্রহণ করুন, গ্রাহকের তথ্য গুছিয়ে রাখুন এবং সাধারণ রিপোর্ট দেখে বুঝুন কোন পণ্য সত্যিই বিক্রি হচ্ছে।',
                'পরিবর্তনের জন্য মানুষও দরকার। কর্মীদের ধৈর্য ধরে প্রশিক্ষণ দিন, নতুন পদ্ধতি কেন ভালো তা বুঝিয়ে বলুন এবং কিছুদিন পুরোনো পদ্ধতিও চালু রাখুন। হঠাৎ বড় পরিবর্তনের চেয়ে ছোট ও ধারাবাহিক পদক্ষেপ অনেক বেশি টেকসই হয়।',
            ],
        },
    },
    {
        slug: 'the-future-of-programming', topic: 'software-engineering', status: 'DRAFT', daysAgo: 1,
        en: {
            title: 'The Future of Programming',
            excerpt: 'As tools write more of the routine code, which skills will matter most for the next generation of programmers?',
            content: [
                'Programming is changing from writing every line by hand to describing what we want and checking what a tool proposes. Assistants can already draft functions, explain unfamiliar code and suggest tests. This does not make programmers unnecessary; it changes where their time goes.',
                'As routine code becomes easier to produce, the valuable skills move upward: understanding a problem clearly, designing simple systems, reading code critically and spotting subtle bugs. Languages are also becoming safer, with stronger type systems and memory safety built in, so whole classes of errors are caught before the program ever runs.',
                'For someone starting today, the advice is encouraging. Learn the fundamentals well, build real projects, and treat new tools as helpers rather than shortcuts. The people who thrive will be the ones who stay curious and keep learning.',
            ],
        },
        bn: {
            title: 'প্রোগ্রামিংয়ের ভবিষ্যৎ',
            excerpt: 'যন্ত্র যখন নিয়মিত কোডের বড় অংশ লিখে ফেলছে, তখন আগামী প্রজন্মের প্রোগ্রামারদের জন্য কোন দক্ষতাগুলো সবচেয়ে গুরুত্বপূর্ণ হবে?',
            content: [
                'প্রোগ্রামিং বদলে যাচ্ছে—প্রতিটি লাইন নিজের হাতে লেখার বদলে আমরা কী চাই তা বর্ণনা করছি এবং টুলের প্রস্তাব যাচাই করছি। অ্যাসিস্ট্যান্টরা এখনই ফাংশনের খসড়া লিখতে, অচেনা কোড ব্যাখ্যা করতে এবং টেস্টের পরামর্শ দিতে পারে। এতে প্রোগ্রামার অপ্রয়োজনীয় হয়ে যান না; বদলে যায় তাঁদের সময় ব্যয়ের জায়গা।',
                'নিয়মিত কোড তৈরি সহজ হলে মূল্যবান দক্ষতা ওপরের দিকে সরে যায়: সমস্যাটি পরিষ্কারভাবে বোঝা, সরল সিস্টেমের নকশা করা, কোড সমালোচনামূলকভাবে পড়া এবং সূক্ষ্ম ত্রুটি ধরা। ভাষাগুলোও নিরাপদ হচ্ছে—শক্তিশালী টাইপ সিস্টেম ও মেমোরি নিরাপত্তা যুক্ত হওয়ায় অনেক ধরনের ভুল প্রোগ্রাম চালানোর আগেই ধরা পড়ে।',
                'যিনি আজ শুরু করছেন, তাঁর জন্য পরামর্শটি উৎসাহজনক। মৌলিক বিষয় ভালোভাবে শিখুন, বাস্তব প্রজেক্ট বানান এবং নতুন টুলকে শর্টকাট নয়, সহায়ক হিসেবে দেখুন। যাঁরা কৌতূহলী থাকবেন এবং শিখতে থাকবেন, তাঁরাই এগিয়ে যাবেন।',
            ],
        },
    },
]

// ---------------------------------------------------------------- helpers
const DAY = 24 * 60 * 60 * 1000
const toTranslation = (t) => ({ title: t.title, excerpt: t.excerpt, content: t.content.join('\n\n') })

// Optional: remove cached blog/topic/dashboard entries so new blogs show up immediately (best effort, never fails the seed).
const clearRedisCache = async () => {
    if (!process.env.REDIS_URL) return
    const prefix = process.env.REDIS_PREFIX || 'kazimahadi'
    const redis = new Redis(process.env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null })
    try {
        await redis.connect()
        let removed = 0
        for (const pattern of [`${prefix}:blogs:*`, `${prefix}:topics:*`, `${prefix}:dashboard:*`]) {
            for await (const batch of redis.scanStream({ match: pattern, count: 200 })) {
                if (batch.length) removed += await redis.del(...batch)
            }
        }
        console.log(`Redis: cleared ${removed} cached entries`)
    } catch (err) {
        console.log(`Redis cleanup skipped (${err.message}). Cached pages refresh by themselves within a few minutes.`)
    } finally {
        redis.disconnect()
    }
}

if (process.env.NODE_ENV === 'production' && !process.argv.includes('--allow-production')) {
    console.error('Refusing to seed: NODE_ENV=production. The seed accounts have publicly known passwords.\nIf you really want this, run: npm run seed -- --allow-production')
    process.exit(1)
}

const summary = { usersCreated: [], usersSkipped: [], topicsCreated: [], topicsSkipped: [], blogsCreated: [], blogsSkipped: [], failed: [] }

try {
    await connectDB()

    const byRole = {}
    for (const u of USERS) {
        const email = u.email.toLowerCase()
        const existing = await Users.findOne({ email })
        if (existing) {
            const note = existing.role !== u.role ? ` (WARNING: existing role is ${existing.role}, expected ${u.role}; left unchanged)` : ''
            summary.usersSkipped.push(`${email}${note}`)
            byRole[u.role] = existing
            continue
        }
        try {
            const password = await bcrypt.hash(u.password, 10) // same as the app: bcryptjs, 10 rounds
            byRole[u.role] = await Users.create({ fullName: u.fullName, email, password, role: u.role })
            summary.usersCreated.push(`${email} (${u.role})`)
        } catch (err) {
            if (err.code === 11000) { // created by someone else a moment ago
                byRole[u.role] = await Users.findOne({ email })
                summary.usersSkipped.push(email)
            } else throw err
        }
    }

    const writer = byRole.WRITER
    if (!writer) throw new Error('Writer account is not available, cannot create blogs')

    // ---- topics (matched by slug, never modified if they exist)
    const topicIds = {}
    for (const t of TOPICS) {
        const existing = await Topic.findOne({ slug: t.slug }).select('_id')
        if (existing) {
            topicIds[t.slug] = existing._id
            summary.topicsSkipped.push(t.slug)
            continue
        }
        try {
            const created = await Topic.create({
                slug: t.slug,
                translations: { bn: { name: t.bn[0], description: t.bn[1] }, en: { name: t.en[0], description: t.en[1] } },
            })
            topicIds[t.slug] = created._id
            summary.topicsCreated.push(`${t.slug} (${t.en[0]} / ${t.bn[0]})`)
        } catch (err) {
            if (err.code === 11000) { // same slug or name created by someone else
                const other = await Topic.findOne({ slug: t.slug }).select('_id')
                if (!other) throw new Error(`Topic "${t.slug}" cannot be created: a topic with the same name already exists under another slug`)
                topicIds[t.slug] = other._id
                summary.topicsSkipped.push(t.slug)
            } else throw err
        }
    }

    // ---- blogs (matched by slug, never modified if they exist)
    for (const [i, b] of BLOGS.entries()) {
        try {
            const existing = await Blog.findOne({ slug: b.slug }).select('_id author')
            if (existing) {
                const note = String(existing.author) !== String(writer._id) ? ' (note: belongs to another author, left unchanged)' : ''
                summary.blogsSkipped.push(`${b.slug}${note}`)
                continue
            }
            const createdAt = new Date(Date.now() - b.daysAgo * DAY)
            const published = b.status === 'PUBLISHED'
            const publishedAt = published ? new Date(createdAt.getTime() + 3 * 60 * 60 * 1000) : undefined

            const blog = new Blog({
                slug: b.slug,
                translations: { bn: toTranslation(b.bn), en: toTranslation(b.en) },
                coverImage: { url: IMAGES[i % IMAGES.length], publicId: `kazimahadi/seed/${b.slug}` },
                author: writer._id,
                topic: topicIds[b.topic],
                status: b.status,
                publishedAt,
                createdAt,
                updatedAt: publishedAt ?? createdAt,
            })
            await blog.save({ timestamps: false }) // keep the realistic dates above; schema validation still runs
            summary.blogsCreated.push(`${b.slug} [${b.status}]`)
        } catch (err) {
            if (err.code === 11000) summary.blogsSkipped.push(`${b.slug} (created by someone else a moment ago)`)
            else summary.failed.push(`${b.slug}: ${err.message}`)
        }
    }

    if (summary.usersCreated.length || summary.topicsCreated.length || summary.blogsCreated.length) await clearRedisCache()
} catch (err) {
    console.error('Seeding failed:', err.message)
    process.exitCode = 1
} finally {
    await mongoose.disconnect()
}

// ---------------------------------------------------------------- report
const list = (title, items) => {
    console.log(`\n${title}: ${items.length}`)
    items.forEach((x) => console.log(`  - ${x}`))
}
console.log('\n================ Seed summary ================')
list('Users created', summary.usersCreated)
list('Users skipped (already exist)', summary.usersSkipped)
list('Topics created', summary.topicsCreated)
list('Topics skipped (already exist)', summary.topicsSkipped)
list('Blogs created', summary.blogsCreated)
list('Blogs skipped (already exist)', summary.blogsSkipped)
if (summary.failed.length) {
    list('FAILED', summary.failed)
    process.exitCode = 1
}
console.log('==============================================')
if (summary.usersCreated.length) console.log('Logins:  admin@test.com / Admin@123456   |   writer@test.com / Writer@123456')