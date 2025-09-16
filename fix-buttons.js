// Script to fix all button styling issues in the application
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Function to fix button classes in a file
function fixButtonsInFile(filePath) {
    try {
        let content = fs.readFileSync(filePath, 'utf8');
        let modified = false;
        
        // Fix primary blue buttons
        const blueButtonRegex = /className="([^"]*)(px-\d+\s+py-\d+\s+bg-blue-600\s+text-white[^"]*hover:bg-blue-700[^"]*)"/g;
        content = content.replace(blueButtonRegex, (match, prefix, buttonClasses) => {
            if (!buttonClasses.includes('btn-override')) {
                modified = true;
                return `className="${prefix}btn-override ${buttonClasses} focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"`;
            }
            return match;
        });
        
        // Fix green buttons
        const greenButtonRegex = /className="([^"]*)(px-\d+\s+py-\d+\s+bg-green-600\s+text-white[^"]*hover:bg-green-700[^"]*)"/g;
        content = content.replace(greenButtonRegex, (match, prefix, buttonClasses) => {
            if (!buttonClasses.includes('btn-override')) {
                modified = true;
                return `className="${prefix}btn-override ${buttonClasses} focus:bg-green-700 active:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-500"`;
            }
            return match;
        });
        
        // Fix red buttons
        const redButtonRegex = /className="([^"]*)(px-\d+\s+py-\d+\s+bg-red-600\s+text-white[^"]*hover:bg-red-700[^"]*)"/g;
        content = content.replace(redButtonRegex, (match, prefix, buttonClasses) => {
            if (!buttonClasses.includes('btn-override')) {
                modified = true;
                return `className="${prefix}btn-override ${buttonClasses} focus:bg-red-700 active:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"`;
            }
            return match;
        });
        
        // Fix orange buttons
        const orangeButtonRegex = /className="([^"]*)(px-\d+\s+py-\d+\s+bg-orange-600\s+text-white[^"]*hover:bg-orange-700[^"]*)"/g;
        content = content.replace(orangeButtonRegex, (match, prefix, buttonClasses) => {
            if (!buttonClasses.includes('btn-override')) {
                modified = true;
                return `className="${prefix}btn-override ${buttonClasses} focus:bg-orange-700 active:bg-orange-800 focus:outline-none focus:ring-2 focus:ring-orange-500"`;
            }
            return match;
        });
        
        // Fix gray/secondary buttons
        const grayButtonRegex = /className="([^"]*)(px-\d+\s+py-\d+\s+border\s+border-gray-[^"]*hover:bg-gray-[^"]*)"/g;
        content = content.replace(grayButtonRegex, (match, prefix, buttonClasses) => {
            if (!buttonClasses.includes('btn-override') && !buttonClasses.includes('focus:outline-none')) {
                modified = true;
                return `className="${prefix}btn-override ${buttonClasses} focus:outline-none focus:ring-2 focus:ring-gray-500"`;
            }
            return match;
        });
        
        if (modified) {
            fs.writeFileSync(filePath, content);
            console.log(`Fixed buttons in: ${filePath}`);
            return true;
        }
        return false;
    } catch (error) {
        console.error(`Error fixing buttons in ${filePath}:`, error.message);
        return false;
    }
}

// Function to recursively find and fix all JSX files
function fixAllButtons(directory) {
    const files = fs.readdirSync(directory);
    let totalFixed = 0;
    
    for (const file of files) {
        const fullPath = path.join(directory, file);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory() && file !== 'node_modules' && file !== '.git') {
            totalFixed += fixAllButtons(fullPath);
        } else if (file.endsWith('.jsx') || file.endsWith('.js')) {
            if (fixButtonsInFile(fullPath)) {
                totalFixed++;
            }
        }
    }
    
    return totalFixed;
}

// Main execution
console.log('Starting button fix process...');
const srcDir = path.join(__dirname, 'src');
const totalFixedFiles = fixAllButtons(srcDir);
console.log(`\nButton fix complete! Fixed ${totalFixedFiles} files.`);
console.log('\nRecommendation: Refresh your browser to see the changes.');
