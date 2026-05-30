# Jishiyu Volunteer Service Team · WeChat Mini Program

A volunteer tech-support service under the School of Computer and Information Science & Software Engineering, Southwest University — providing free computer repair and IT assistance to all students and faculty.

## Features

### Three Roles, One Platform

| Role | Capabilities |
|------|-------------|
| **Student** | Submit repair requests, track order status, browse FAQ |
| **Volunteer** | Claim tasks from the order pool, handle repairs, log results |
| **Advisor** | Manage team members, view analytics dashboard, oversee all orders |

### Key Screens

- **Splash** → Identity verification entry point
- **Login** → Three-role login (Student / Volunteer / Advisor)
- **Student portal**: Submit request → My Orders → FAQ
- **Volunteer portal**: Task pool → My Tasks
- **Advisor portal**: Order management → Member management → Statistics
- **Profile**: Personal info, feedback submission

## Tech Stack

- **Framework**: Native WeChat Mini Program (not Taro / uni-app)
- **Render Engine**: Skyline
- **Backend**: Tencent CloudBase (Env ID: `cloud1-d9gb7hbeu91359bd9`)
- **Cloud Functions**: Node.js
- **Database**: CloudBase NoSQL
- **Testing**: Jest

## Local Development

### Prerequisites

- WeChat DevTools (latest stable)
- Node.js >= 16
- CloudBase cloud development enabled

### Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Open the project root in WeChat DevTools

# 3. Enable CloudBase in DevTools and verify the environment ID
```

### Running Tests

```bash
npm test
```

## Project Structure

```
├── pages/              # All pages
│   ├── splash/         # Splash screen
│   ├── login/          # Login screen
│   ├── student-home/   # Student dashboard
│   ├── member-home/    # Volunteer dashboard
│   ├── advisor-home/   # Advisor dashboard
│   ├── profile/        # User profile
│   ├── feedback/       # Feedback form
│   ├── student/        # Student subpackage (submit/orders/FAQ)
│   ├── member/         # Volunteer subpackage (pool/tasks)
│   ├── advisor/        # Advisor subpackage (manage/members/stats)
│   └── shared/          # Shared subpackage (order detail/review)
├── components/         # Reusable UI components
├── cloudfunctions/     # Cloud Functions
├── behaviors/          # Shared behaviors
├── images/             # Image assets
├── __tests__/          # Test files
└── database-schemas/   # Database schema docs
```

## Contributing

1. Fork this repository
2. Create a feature branch: `git checkout -b feat/xxx`
3. Commit your changes: `git commit -m "feat: add xxx"`
4. Push to remote: `git push origin feat/xxx`
5. Open a Pull Request

## License

Licensed under the terms in the LICENSE file of this repository.
