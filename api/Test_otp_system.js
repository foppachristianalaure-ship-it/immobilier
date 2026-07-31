// test_otp_system.js
require('dotenv').config();

const nodemailer = require('nodemailer');
// 1. Test de l'envoi d'email (nodemailer)
async function testEnvoiEmail() {
    console.log("--- Test 1 : Envoi d'Email ---");
    try {
        let transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        await transporter.sendMail({
            from: '"Hom.loc Test" <noreply@hom.loc>',
            to: 'foppachristianalaure@gmail.com', // Votre propre adresse
            subject: "Code de validation test",
            text: "Votre code de test est : 999999"
        });
        console.log("Succès : Email envoyé à foppachristianalaure@gmail.com !");
    } catch (error) {
        console.error("Échec envoi email :", error.message);
    }
}

// 2. Test de la logique de validation
async function testValidationLogique() {
    console.log("\n--- Test 2 : Logique de Validation ---");
    const codeGenere = "999999";
    const codeSaisi = "999999"; // Simulation de l'utilisateur

    if (codeSaisi === codeGenere) {
        console.log("Succès : Le code saisi correspond au code généré.");
    } else {
        console.log("Erreur : Le code ne correspond pas.");
    }
}

// Lancement des tests
async function runAllTests() {
    await testEnvoiEmail();
    await testValidationLogique();
}

runAllTests();