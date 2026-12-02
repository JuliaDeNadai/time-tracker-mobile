import Colors from '@/constants/colors'
import Fonts from '@/constants/fonts'
import { TimeEntry } from '@/infra/models'
import { formatDate, formatTime, parseApiDate, refName, serviceNames } from '@/utils/time'
import { Ionicons } from '@expo/vector-icons'
import React from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

const RecordCard: React.FC<{ entry: TimeEntry, onEdit: () => void }> = ({ entry, onEdit }) => {
    const clockIn = parseApiDate(entry.clock_in)
    const clockOut = parseApiDate(entry.clock_out)
    const services = serviceNames(entry.services)

    return (
        <TouchableOpacity style={styles.card} onPress={onEdit} activeOpacity={0.8}>
            <View style={styles.row}>
                <Text style={styles.company}>{refName(entry.company)}</Text>
                <Text style={styles.date}>
                    {clockIn ? formatDate(clockIn) : '--'} - {entry.total_hours ?? '--:--'}
                </Text>
            </View>
            <View style={styles.services}>
                {services.map((name, index) => (
                    <Text key={`${name}-${index}`} style={styles.service}>- {name}</Text>
                ))}
                {!!entry.details && <Text style={styles.description}>{entry.details}</Text>}
            </View>
            <View style={styles.footer}>
                <View>
                    <Text style={styles.time}>Entrada: {clockIn ? formatTime(clockIn) : '--:--'}</Text>
                    <Text style={styles.time}>Saída: {clockOut ? formatTime(clockOut) : '--:--'}</Text>
                </View>
                <Ionicons name="create-outline" size={20} color={Colors.green_dark} />
            </View>
        </TouchableOpacity>
    )
}

export default RecordCard

const styles = StyleSheet.create({
    card:{
        marginHorizontal:4,
        paddingVertical:12,
        paddingLeft:15,
        paddingRight:16,
        borderRadius:12,
        backgroundColor:Colors.background,
        shadowColor:'#000',
        shadowOpacity:0.06,
        shadowRadius:6,
        shadowOffset:{ width:0, height:2 },
        elevation:2
    },
    row:{
        flexDirection:'row',
        justifyContent:'space-between',
        alignItems:'flex-start',
        gap:12
    },
    company:{
        flex:1,
        fontFamily:Fonts.signikaSemiBold,
        fontSize:16,
        lineHeight:25,
        color:Colors.text_card
    },
    date:{
        fontFamily:Fonts.signikaSemiBold,
        fontSize:16,
        lineHeight:25,
        color:Colors.text_card
    },
    services:{
        marginTop:4,
        gap:2
    },
    service:{
        fontFamily:Fonts.signikaLight,
        fontSize:13,
        lineHeight:18,
        color:Colors.text_card
    },
    description:{
        marginTop:4,
        fontFamily:Fonts.signikaLight,
        fontSize:12,
        lineHeight:18,
        color:Colors.text_muted
    },
    footer:{
        marginTop:8,
        flexDirection:'row',
        justifyContent:'space-between',
        alignItems:'flex-end'
    },
    time:{
        textAlign:'left',
        fontFamily:Fonts.signikaSemiBold,
        fontSize:13,
        lineHeight:17,
        color:Colors.text_card
    }
})
