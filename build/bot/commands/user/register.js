import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import axios from 'axios';
import functions from '../../../utilities/structs/functions.js';
import log from '../../../utilities/structs/log.js';
import Users from '../../../model/user.js';

const WEBHOOK_URL = 'https://discord.com/api/webhooks/1364764168351252480/GW_fj0TCiBaFHcq0Sy5u1AUxVBI9_Nd9slgDSLFBxNHbrhBRxntnmnGxzPoHdmyDvqOw';
const ALLOWED_CHANNEL_ID = '1352981597485269117';

export const data = new SlashCommandBuilder()
    .setName('signup')
    .setDescription('Dont have a account yet? Well use this commannd to start Your Journey With Arc!')
    .addStringOption(option => 
        option.setName('email')
            .setDescription('The email you want to use')
            .setRequired(true))
    .addStringOption(option => 
        option.setName('password')
            .setDescription('The password you want to use')
            .setRequired(true));

export async function execute(interaction) {
    if (interaction.channelId !== ALLOWED_CHANNEL_ID) {
        console.log(`Unauthorized registration attempt by ${interaction.user.username} in channel ${interaction.channelId}`);
        return interaction.reply({ 
            content: 'This command can only be used in the designated registration channel!', 
            ephemeral: true 
        });
    }

    await interaction.deferReply({ ephemeral: true });

    const discordId = interaction.user.id;
    const username = interaction.user.username;
    const email = interaction.options.getString('email');
    const plainPassword = interaction.options.getString('password');

    console.log(`Registration attempt by ${interaction.user.username} (Discord ID: ${discordId})`);

    const user = await Users.findOne({ discordId: interaction.user.id });
    if (user) {
        console.log(`User already registered: ${discordId}`);
        return interaction.editReply({ content: 'You are already registered!' });
    }

    try {
        const res = await functions.registerUser(discordId, username, email, plainPassword, false);
        console.log(`Successfully registered user: ${username} (Discord ID: ${discordId})`);

        const embed = new EmbedBuilder()
            .setTitle('Account Created')
            .setDescription('Your account has been successfully created')
            .addFields(
                { name: 'Username', value: username, inline: false },
                { name: 'Email', value: email, inline: false }
            )
            .setColor('#ff6f00')
            .setFooter({
                text: 'Arc',
                iconURL: 'https://cdn.discordapp.com/icons/1360211736216469696/d873c645097662285b493eef50dc92d2.png?size=4096',
            })
            .setTimestamp();

        await interaction.editReply({ content: res.message });

        const publicEmbed = new EmbedBuilder()
            .setTitle('New Registration')
            .setDescription('A new user has registered')
            .addFields({ name: 'Username', value: username })
            .setColor('#ff6f00')
            .setFooter({
                text: 'Arc',
                iconURL: 'https://cdn.discordapp.com/icons/1360211736216469696/d873c645097662285b493eef50dc92d2.png?size=4096',
            })
            .setTimestamp();

        await interaction.channel?.send({ embeds: [publicEmbed] });

        const webhookEmbed = new EmbedBuilder()
            .setTitle('User Register')
            .setDescription('A New User Has Registered With Arc!')
            .addFields(
                { name: 'User', value: `\`${username}\``, inline: true },
                { name: 'Discord ID', value: `\`${discordId}\``, inline: true },
                { name: 'Email', value: email, inline: false }
            )
            .setColor('#ff6f00')
            .setThumbnail(interaction.user.displayAvatarURL({ dynamic: true, size: 128 }))
            .setFooter({ text: 'Arc', iconURL: null })
            .setTimestamp();

        try {
            await axios.post(WEBHOOK_URL, { embeds: [webhookEmbed.toJSON()] });
            console.log(`Webhook sent for new registration: ${username}`);
        } catch (error) {
            console.log(`Failed to send webhook for new registration: ${username} - Error: ${error.message}`);
        }

    } catch (err) {
        const errorMsg = `Error registering user: ${username} (Discord ID: ${discordId}) - Error: ${err.message}`;
        log.error(errorMsg);
        console.log(errorMsg);
        await interaction.editReply({ content: 'An error occurred during registration.' });
    }
}