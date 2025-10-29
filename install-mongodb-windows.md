# MongoDB Installation Guide for Windows

## Quick Installation Options

### Option 1: MongoDB Community Server (Recommended)

1. **Download MongoDB:**
   - Go to https://www.mongodb.com/try/download/community
   - Select "Windows" and "msi" package
   - Download the latest version

2. **Install MongoDB:**
   - Run the downloaded .msi file
   - Choose "Complete" installation
   - Install MongoDB as a Service (recommended)
   - Install MongoDB Compass (optional GUI tool)

3. **Start MongoDB Service:**
   ```cmd
   # Start MongoDB service
   net start MongoDB
   
   # Or use Services.msc to start "MongoDB" service
   ```

### Option 2: Using Chocolatey (If you have Chocolatey installed)

```powershell
# Install MongoDB
choco install mongodb

# Start MongoDB service
net start MongoDB
```

### Option 3: Using Docker (Alternative)

```bash
# Pull and run MongoDB in Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or with persistent data
docker run -d -p 27017:27017 -v mongodb_data:/data/db --name mongodb mongo:latest
```

## Verify Installation

```cmd
# Check if MongoDB is running
mongosh --eval "db.runCommand('ping')"

# Or check the service status
sc query MongoDB
```

## Troubleshooting

### If MongoDB service won't start:
1. Check Windows Services (services.msc)
2. Look for "MongoDB" service
3. Right-click → Start
4. If it fails, check Event Viewer for errors

### Alternative: Run MongoDB manually
```cmd
# Navigate to MongoDB bin directory (usually)
cd "C:\Program Files\MongoDB\Server\7.0\bin"

# Start MongoDB manually
mongod --dbpath "C:\data\db"
```

## Quick Test
Once MongoDB is running, test the connection:
```cmd
mongosh
# Should connect to MongoDB shell
```