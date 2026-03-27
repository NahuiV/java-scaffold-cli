#!/usr/bin/env node

const inquirer = require('inquirer');
const fs = require('fs-extra');
const path = require('path');
const ejs = require('ejs');
const chalk = require('chalk');

const CURR_DIR = process.cwd();

const QUESTIONS = [
  {
    name: 'projectName',
    type: 'input',
    message: 'Project name:',
    validate: (input) => {
      if (/^([A-Za-z\-\\_\d])+$/.test(input)) return true;
      return 'Project name may only include letters, numbers, underscores and hashes.';
    }
  },
  {
    name: 'groupId',
    type: 'input',
    message: 'Group ID (e.g., com.example):',
    default: 'com.example'
  },
  {
    name: 'javaVersion',
    type: 'list',
    message: 'Java Version:',
    choices: ['17', '21', '8', '11'],
    default: '17'
  },
  {
    name: 'architecture',
    type: 'list',
    message: 'Choose Architecture:',
    choices: [
      { name: 'Standard Layered (controller, service, repository, model)', value: 'layered' },
      { name: 'Hexagonal + DDD (domain, application, infrastructure)', value: 'hexagonal' }
    ]
  }
];

async function run() {
  console.log(chalk.blue.bold('\n--- Java Project Scaffolder ---\n'));

  const answers = await inquirer.prompt(QUESTIONS);
  const { projectName, groupId, javaVersion, architecture } = answers;

  const projectPath = path.join(CURR_DIR, projectName);
  const templatePath = path.join(__dirname, '..', 'templates');

  if (fs.existsSync(projectPath)) {
    console.log(chalk.red(`Folder ${projectName} already exists. Please delete it or use another name.`));
    return;
  }

  fs.mkdirSync(projectPath);

  // Helper variables
  const packageName = projectName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const className = projectName.charAt(0).toUpperCase() + projectName.slice(1).replace(/[^a-zA-Z0-9]/g, '');
  const packagePath = path.join(projectPath, 'src', 'main', 'java', ...groupId.split('.'), packageName);

  // 1. Create directory structure based on architecture
  const folders = [];
  if (architecture === 'layered') {
    folders.push('controller', 'service', 'repository', 'model');
  } else if (architecture === 'hexagonal') {
    folders.push(
      'domain/model',
      'domain/ports/in',
      'domain/ports/out',
      'domain/service',
      'application/usecase',
      'infrastructure/adapters/in/web',
      'infrastructure/adapters/out/persistence',
      'infrastructure/config'
    );
  }

  folders.forEach(f => {
    fs.ensureDirSync(path.join(packagePath, f));
  });

  // Resources folder
  fs.ensureDirSync(path.join(projectPath, 'src', 'main', 'resources'));

  // 2. Process and Copy Common Templates
  const templateData = { projectName, groupId, javaVersion, packageName, className };

  const renderAndSave = (templateName, destPath) => {
    const templateContent = fs.readFileSync(path.join(templatePath, 'common', templateName), 'utf8');
    const rendered = ejs.render(templateContent, templateData);
    fs.writeFileSync(path.join(projectPath, destPath), rendered);
  };

  renderAndSave('build.gradle.ejs', 'build.gradle');
  renderAndSave('settings.gradle.ejs', 'settings.gradle');
  renderAndSave('Application.java.ejs', path.join('src', 'main', 'java', ...groupId.split('.'), packageName, `${className}Application.java`));
  
  // Empty application.properties
  fs.writeFileSync(path.join(projectPath, 'src', 'main', 'resources', 'application.properties'), '# Configuration\n');

  console.log(chalk.green.bold(`\nSuccess! Project ${projectName} created at ${projectPath}`));
  console.log(chalk.yellow(`\nTo get started:`));
  console.log(chalk.white(`  cd ${projectName}`));
  console.log(chalk.white(`  # Run your project (with java installed)`));
}

run();
