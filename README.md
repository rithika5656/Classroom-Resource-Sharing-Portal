# 📚 Classroom Resource Sharing Portal

A central academic hub for students to upload, organize, and share educational resources like notes, assignments, and study materials.

## 🎯 Problem Statement

Notes and study materials are often scattered across WhatsApp groups, making it difficult to find and organize important academic resources. This portal provides a centralized solution for sharing and accessing classroom materials.

## ✨ Features

- **📤 Upload Resources** - Upload notes, assignments, and study materials (PDF, DOC, PPT, TXT, Excel, Images)
- **📥 Download Resources** - Easy one-click download with download counter
- **📁 Subject-wise Organization** - Resources organized by subjects for easy navigation
- **🔍 Search Functionality** - Search across all resources and subjects
- **📊 Statistics Dashboard** - View total subjects, resources, and downloads
- **➕ Add Custom Subjects** - Create new subject categories as needed
- **🗑️ Delete Resources** - Remove outdated or incorrect materials

## 🛠️ Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js with Express.js
- **Database**: SQLite (using better-sqlite3)
- **File Upload**: Multer
- **Icons**: Font Awesome

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/rithika5656/Classroom-Resource-Sharing-Portal.git
   cd Classroom-Resource-Sharing-Portal
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

4. **Open in browser**
   ```
   http://localhost:3000
   ```

## 📁 Project Structure

```
Classroom-Resource-Sharing-Portal/
├── public/
│   ├── index.html      # Main HTML page
│   ├── styles.css      # Stylesheet
│   └── app.js          # Frontend JavaScript
├── uploads/            # Uploaded files directory (auto-created)
├── server.js           # Express server & API routes
├── package.json        # Project dependencies
├── resources.db        # SQLite database (auto-created)
└── README.md           # Project documentation
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/subjects` | Get all subjects with resource count |
| POST | `/api/subjects` | Add a new subject |
| GET | `/api/resources` | Get all resources |
| GET | `/api/resources/:subjectId` | Get resources by subject |
| GET | `/api/search?q=query` | Search resources |
| POST | `/api/upload` | Upload a new resource |
| GET | `/api/download/:id` | Download a resource |
| DELETE | `/api/resources/:id` | Delete a resource |

## 📝 Default Subjects

The portal comes with pre-configured subjects:
- Mathematics
- Physics
- Chemistry
- Computer Science
- English
- Biology

## 📱 Screenshots

### Home Page
- Clean dashboard with statistics
- Subject cards showing resource count
- Recent uploads list

### Upload Modal
- Easy-to-use form
- Drag and drop file upload
- Subject selection dropdown

## 🚀 Future Enhancements

- [ ] User authentication and profiles
- [ ] Comments and ratings on resources
- [ ] Preview documents in browser
- [ ] Email notifications for new uploads
- [ ] Mobile app version

## 👥 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- Font Awesome for icons
- Google Fonts for Inter font family

---

Made with ❤️ for Students
